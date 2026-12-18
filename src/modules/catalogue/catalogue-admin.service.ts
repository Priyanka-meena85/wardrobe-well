import "server-only";
import { Types } from "mongoose";
import { AppError } from "@/lib/api/errors";
import { connectToDatabase } from "@/lib/db/mongoose";
import {
  deleteMedia,
  isProductMediaId,
  verifyUploadedImage,
} from "@/lib/media/cloudinary.server";
import {
  CategoryModel,
  ProductMediaModel,
  ProductModel,
  ProductVariantModel,
} from "@/models";
import { toMediaDTO, toObjectId, toVariantDTO } from "./catalogue.service";
import type { MediaInput, ProductInput, VariantInput } from "./schemas";
import { slugify } from "./slug";
import type { ProductStatus } from "./constants";

const isDuplicateKey = (e: unknown) => (e as { code?: number }).code === 11000;

async function assertCategoriesExist(ids: string[]) {
  if (ids.length === 0) return;
  const found = await CategoryModel.countDocuments({ _id: { $in: ids.map(toObjectId) } });
  if (found !== new Set(ids).size)
    throw new AppError("VALIDATION_ERROR", "One or more categories do not exist");
}

export async function listAdminProducts(opts: {
  status?: ProductStatus;
  q?: string;
  page?: number;
  limit?: number;
}) {
  await connectToDatabase();
  const page = Math.max(1, opts.page ?? 1);
  const limit = Math.min(100, opts.limit ?? 25);
  const filter: Record<string, unknown> = {};
  if (opts.status) filter.status = opts.status;
  if (opts.q)
    filter.name = {
      $regex: opts.q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      $options: "i",
    };
  const [rows, total] = await Promise.all([
    ProductModel.find(filter)
      .sort({ updatedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    ProductModel.countDocuments(filter),
  ]);
  return {
    items: rows.map((p) => ({
      id: p._id.toString(),
      name: p.name,
      slug: p.slug,
      status: p.status as ProductStatus,
      imagePublicId: p.primaryImagePublicId ?? undefined,
      updatedAt: (p as unknown as { updatedAt: Date }).updatedAt.toISOString(),
    })),
    total,
    page,
    pageSize: limit,
  };
}

export async function createProduct(input: ProductInput, actorId: string) {
  await connectToDatabase();
  await assertCategoriesExist(input.categoryIds);
  const base = input.slug ?? slugify(input.name);
  if (!base)
    throw new AppError("VALIDATION_ERROR", "Could not derive a slug from the name");

  for (let attempt = 0; attempt < 6; attempt++) {
    const slug = attempt === 0 ? base : `${base}-${attempt + 1}`;
    try {
      const doc = await ProductModel.create({
        ...input,
        slug,
        status: "DRAFT",
        createdBy: actorId,
        updatedBy: actorId,
      });
      return { id: doc._id.toString(), slug };
    } catch (e) {
      if (!isDuplicateKey(e)) throw e;
      if (input.slug) throw new AppError("CONFLICT", "That slug is already in use");
    }
  }
  throw new AppError("CONFLICT", "Could not find a free slug; choose one manually");
}

export async function updateProduct(
  id: string,
  patch: Partial<ProductInput>,
  actorId: string,
) {
  await connectToDatabase();
  if (patch.categoryIds) await assertCategoriesExist(patch.categoryIds);
  try {
    const res = await ProductModel.updateOne(
      { _id: toObjectId(id) },
      { $set: { ...patch, updatedBy: actorId } },
    );
    if (res.matchedCount === 0) throw new AppError("NOT_FOUND", "Product not found");
  } catch (e) {
    if (isDuplicateKey(e)) throw new AppError("CONFLICT", "That slug is already in use");
    throw e;
  }
}

/** What must be true before a product can go live. Returned as a list so the editor can show every gap. */
export async function getPublishProblems(productId: Types.ObjectId): Promise<string[]> {
  const [product, activeVariants, mediaCount] = await Promise.all([
    ProductModel.findById(productId).lean(),
    ProductVariantModel.find({ productId, status: "ACTIVE" }).lean(),
    ProductMediaModel.countDocuments({ productId }),
  ]);
  if (!product) return ["Product not found"];
  const problems: string[] = [];
  if (!product.description || product.description.length < 20)
    problems.push("Add a description (at least 20 characters)");
  if (product.categoryIds.length === 0) problems.push("Assign at least one category");
  if (mediaCount === 0) problems.push("Upload at least one image");
  if (activeVariants.length === 0) problems.push("Add at least one active variant");
  if (activeVariants.some((v) => v.price.selling <= 0))
    problems.push("Every active variant needs a price above zero");
  return problems;
}

export async function changeProductStatus(
  id: string,
  status: ProductStatus,
  actorId: string,
) {
  await connectToDatabase();
  const _id = toObjectId(id);
  const product = await ProductModel.findById(_id).lean();
  if (!product) throw new AppError("NOT_FOUND", "Product not found");

  if (status === "PUBLISHED") {
    const problems = await getPublishProblems(_id);
    if (problems.length)
      throw new AppError("VALIDATION_ERROR", "Product is not ready to publish", problems);
  }
  await ProductModel.updateOne(
    { _id },
    {
      $set: {
        status,
        updatedBy: actorId,
        ...(status === "PUBLISHED" && !product.publishedAt
          ? { publishedAt: new Date() }
          : {}),
      },
    },
  );
}

/* ---------- variants ---------- */

function variantDoc(input: VariantInput) {
  return {
    sku: input.sku,
    size: input.size,
    color: input.color,
    colorHex: input.colorHex,
    price: { mrp: input.mrp, selling: input.selling, taxRateBps: input.taxRateBps },
    status: input.status,
    fulfillmentPolicy: input.fulfillmentPolicy,
    productionLeadDays: input.productionLeadDays,
  };
}

function rethrowVariantConflict(e: unknown): never {
  if (isDuplicateKey(e)) {
    throw new AppError(
      "CONFLICT",
      "That SKU, or that colour and size combination, already exists",
    );
  }
  throw e;
}

export async function addVariant(productId: string, input: VariantInput) {
  await connectToDatabase();
  const _id = toObjectId(productId);
  if (!(await ProductModel.exists({ _id })))
    throw new AppError("NOT_FOUND", "Product not found");
  try {
    const doc = await ProductVariantModel.create({
      productId: _id,
      ...variantDoc(input),
    });
    return toVariantDTO(doc.toObject());
  } catch (e) {
    rethrowVariantConflict(e);
  }
}

/** Refuse changes that would leave a PUBLISHED product with nothing to sell. */
async function assertStillSellable(
  productId: Types.ObjectId,
  excludingVariant: Types.ObjectId,
) {
  const product = await ProductModel.findById(productId, { status: 1 }).lean();
  if (product?.status !== "PUBLISHED") return;
  const others = await ProductVariantModel.countDocuments({
    productId,
    status: "ACTIVE",
    _id: { $ne: excludingVariant },
  });
  if (others === 0) {
    throw new AppError(
      "VALIDATION_ERROR",
      "A published product needs at least one active variant. Unpublish it first.",
    );
  }
}

export async function updateVariant(
  productId: string,
  variantId: string,
  input: VariantInput,
) {
  await connectToDatabase();
  const pid = toObjectId(productId);
  const vid = toObjectId(variantId);
  if (input.status === "INACTIVE") await assertStillSellable(pid, vid);
  try {
    const doc = await ProductVariantModel.findOneAndUpdate(
      { _id: vid, productId: pid },
      { $set: variantDoc(input) },
      { returnDocument: "after", runValidators: true },
    ).lean();
    if (!doc) throw new AppError("NOT_FOUND", "Variant not found");
    return toVariantDTO(doc);
  } catch (e) {
    rethrowVariantConflict(e);
  }
}

export async function deleteVariant(productId: string, variantId: string) {
  await connectToDatabase();
  const pid = toObjectId(productId);
  const vid = toObjectId(variantId);
  await assertStillSellable(pid, vid);
  const res = await ProductVariantModel.deleteOne({ _id: vid, productId: pid });
  if (res.deletedCount === 0) throw new AppError("NOT_FOUND", "Variant not found");
}

/* ---------- media ---------- */

export async function syncPrimaryImage(productId: Types.ObjectId) {
  const [first, second] = await ProductMediaModel.find({ productId })
    .sort({ sortOrder: 1 })
    .limit(2)
    .lean();
  await ProductModel.updateOne(
    { _id: productId },
    {
      ...(first
        ? {
            $set: {
              primaryImagePublicId: first.publicId,
              ...(second ? { secondaryImagePublicId: second.publicId } : {}),
            },
          }
        : {}),
      $unset: {
        ...(first ? {} : { primaryImagePublicId: "" }),
        ...(second ? {} : { secondaryImagePublicId: "" }),
      },
    },
  );
}

export async function addMedia(productId: string, input: MediaInput) {
  await connectToDatabase();
  const pid = toObjectId(productId);
  if (!isProductMediaId(input.publicId)) {
    throw new AppError("FORBIDDEN", "Image is not in the product media folder");
  }
  if (!(await ProductModel.exists({ _id: pid })))
    throw new AppError("NOT_FOUND", "Product not found");
  await verifyUploadedImage(input.publicId);
  if (await ProductMediaModel.exists({ publicId: input.publicId })) {
    throw new AppError("CONFLICT", "This image is already attached to a product");
  }
  if (input.variantId) {
    const ok = await ProductVariantModel.exists({
      _id: toObjectId(input.variantId),
      productId: pid,
    });
    if (!ok)
      throw new AppError("VALIDATION_ERROR", "Variant does not belong to this product");
  }
  const last = await ProductMediaModel.findOne({ productId: pid })
    .sort({ sortOrder: -1 })
    .lean();
  try {
    const doc = await ProductMediaModel.create({
      productId: pid,
      ...input,
      sortOrder: (last?.sortOrder ?? -1) + 1,
    });
    await syncPrimaryImage(pid);
    return toMediaDTO(doc.toObject());
  } catch (e) {
    if (isDuplicateKey(e))
      throw new AppError("CONFLICT", "This image is already attached to a product");
    throw e;
  }
}

export async function removeMedia(productId: string, mediaId: string) {
  await connectToDatabase();
  const pid = toObjectId(productId);
  const doc = await ProductMediaModel.findOneAndDelete({
    _id: toObjectId(mediaId),
    productId: pid,
  }).lean();
  if (!doc) throw new AppError("NOT_FOUND", "Image not found");
  await syncPrimaryImage(pid);
  // A published product must keep at least one image.
  const product = await ProductModel.findById(pid, { status: 1 }).lean();
  if (
    product?.status === "PUBLISHED" &&
    (await ProductMediaModel.countDocuments({ productId: pid })) === 0
  ) {
    await ProductModel.updateOne({ _id: pid }, { $set: { status: "DRAFT" } });
  }
  // Best effort: the DB row is the source of truth; an orphaned file is harmless.
  if (!doc.publicId.startsWith("/images/")) {
    await deleteMedia(doc.publicId).catch(() => undefined);
  }
}

export async function reorderMedia(productId: string, order: string[]) {
  await connectToDatabase();
  const pid = toObjectId(productId);
  const ids = order.map(toObjectId);
  const existing = await ProductMediaModel.countDocuments({
    productId: pid,
    _id: { $in: ids },
  });
  if (existing !== ids.length)
    throw new AppError("VALIDATION_ERROR", "Order contains unknown images");
  await ProductMediaModel.bulkWrite(
    ids.map((_id, i) => ({
      updateOne: { filter: { _id, productId: pid }, update: { $set: { sortOrder: i } } },
    })),
  );
  await syncPrimaryImage(pid);
}
