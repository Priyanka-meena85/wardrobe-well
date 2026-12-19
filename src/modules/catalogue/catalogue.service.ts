import "server-only";
import { Types, type PipelineStage } from "mongoose";
import { AppError } from "@/lib/api/errors";
import { connectToDatabase } from "@/lib/db/mongoose";
import {
  CatalogueCollectionModel,
  CategoryModel,
  ProductMediaModel,
  ProductModel,
  ProductVariantModel,
} from "@/models";
import { STANDARD_SIZES } from "./constants";
import { listQuerySchema, type ListQuery } from "./schemas";
import type {
  Facets,
  MediaDTO,
  ProductDetail,
  ProductListItem,
  ProductListResult,
  VariantDTO,
} from "./types";

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const NEW_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

export function toObjectId(id: string): Types.ObjectId {
  if (
    !Types.ObjectId.isValid(id) ||
    String(new Types.ObjectId(id)) !== id.toLowerCase()
  ) {
    throw new AppError("NOT_FOUND", "Not found");
  }
  return new Types.ObjectId(id);
}

/** A category plus all of its descendants, so /category/lehengas includes its sub-categories. */
async function categoryIdsWithDescendants(slug: string): Promise<Types.ObjectId[]> {
  const root = await CategoryModel.findOne({ slug, status: "ACTIVE" }).lean();
  if (!root) return [];
  const ids = [root._id];
  let frontier = [root._id];
  for (let depth = 0; depth < 4 && frontier.length; depth++) {
    const kids = await CategoryModel.find(
      { parentId: { $in: frontier }, status: "ACTIVE" },
      { _id: 1 },
    ).lean();
    frontier = kids.map((k) => k._id);
    ids.push(...frontier);
  }
  return ids;
}

const emptyResult = (page: number, pageSize: number): ProductListResult => ({
  items: [],
  total: 0,
  page,
  pageSize,
  totalPages: 0,
});

export async function listProducts(
  query: ListQuery,
  opts: { productIds?: Types.ObjectId[] } = {},
): Promise<ProductListResult> {
  await connectToDatabase();
  const { page, limit } = query;

  const match: Record<string, unknown> = { status: "PUBLISHED" };
  if (opts.productIds) match._id = { $in: opts.productIds };
  if (query.q) match.$text = { $search: query.q };
  if (query.category) {
    const ids = await categoryIdsWithDescendants(query.category);
    if (ids.length === 0) return emptyResult(page, limit);
    match.categoryIds = { $in: ids };
  }
  if (query.collection) {
    const col = await CatalogueCollectionModel.findOne({
      slug: query.collection,
      status: "ACTIVE",
    }).lean();
    if (!col) return emptyResult(page, limit);
    match._id = { $in: col.productIds };
  }
  if (query.fabric)
    match.fabric = { $regex: `^${escapeRegex(query.fabric)}$`, $options: "i" };
  if (query.occasion) match.occasion = query.occasion.toLowerCase();
  if (query.pattern)
    match.pattern = { $regex: `^${escapeRegex(query.pattern)}$`, $options: "i" };
  if (query.madeToOrder === "true") match.isMadeToOrderAvailable = true;
  if (query.madeToOrder === "false") match.isMadeToOrderAvailable = false;
  if (query.flag)
    match[
      query.flag === "bestseller"
        ? "isBestseller"
        : query.flag === "new"
          ? "isNewArrival"
          : "isFeatured"
    ] = true;

  // A product matches variant filters if at least one ACTIVE variant satisfies all of them together.
  const variantMatch: Record<string, unknown> = {
    $expr: { $eq: ["$productId", "$$pid"] },
    status: "ACTIVE",
  };
  if (query.size?.length) variantMatch.size = { $in: query.size };
  if (query.color?.length) variantMatch.color = { $in: query.color };
  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    variantMatch["price.selling"] = {
      ...(query.minPrice !== undefined ? { $gte: query.minPrice } : {}),
      ...(query.maxPrice !== undefined ? { $lte: query.maxPrice } : {}),
    };
  }

  const sort: Record<string, 1 | -1 | { $meta: "textScore" }> =
    query.sort === "price-asc"
      ? { minSelling: 1, _id: 1 }
      : query.sort === "price-desc"
        ? { minSelling: -1, _id: 1 }
        : query.sort === "rating"
          ? { ratingAverage: -1, ratingCount: -1, _id: 1 }
          : query.sort === "bestselling"
            ? { isBestseller: -1, ratingCount: -1, _id: 1 }
            : query.sort === "popular"
              ? { ratingCount: -1, ratingAverage: -1, _id: 1 }
              : query.sort === "newest" || !query.q
                ? { publishedAt: -1, _id: 1 }
                : { score: { $meta: "textScore" }, _id: 1 };

  const pipeline: PipelineStage[] = [
    { $match: match },
    ...(query.q
      ? ([{ $addFields: { score: { $meta: "textScore" } } }] as PipelineStage[])
      : []),
    {
      $lookup: {
        from: "productVariants",
        let: { pid: "$_id" },
        pipeline: [{ $match: variantMatch }, { $project: { price: 1 } }],
        as: "vs",
      },
    },
    { $match: { "vs.0": { $exists: true } } },
    {
      $addFields: {
        minSelling: { $min: "$vs.price.selling" },
        minMrp: { $min: "$vs.price.mrp" },
      },
    },
    ...(query.onSale
      ? ([{ $match: { $expr: { $lt: ["$minSelling", "$minMrp"] } } }] as PipelineStage[])
      : []),
    {
      $lookup: {
        from: "categories",
        localField: "categoryIds",
        foreignField: "_id",
        as: "cats",
      },
    },
    {
      $facet: {
        items: [
          { $sort: sort as Record<string, 1 | -1> },
          { $skip: (page - 1) * limit },
          { $limit: limit },
          {
            $project: {
              slug: 1,
              name: 1,
              primaryImagePublicId: 1,
              secondaryImagePublicId: 1,
              isBestseller: 1,
              isFeatured: 1,
              isNewArrival: 1,
              minSelling: 1,
              minMrp: 1,
              ratingAverage: 1,
              ratingCount: 1,
              isMadeToOrderAvailable: 1,
              publishedAt: 1,
              categoryLabel: { $arrayElemAt: ["$cats.name", 0] },
            },
          },
        ],
        total: [{ $count: "n" }],
      },
    },
  ];

  const [res] = await ProductModel.aggregate<{
    items: Array<{
      _id: Types.ObjectId;
      slug: string;
      name: string;
      primaryImagePublicId?: string;
      secondaryImagePublicId?: string;
      isBestseller?: boolean;
      isFeatured?: boolean;
      isNewArrival?: boolean;
      minSelling: number;
      minMrp: number;
      ratingAverage: number;
      ratingCount: number;
      isMadeToOrderAvailable: boolean;
      publishedAt?: Date;
      categoryLabel?: string;
    }>;
    total: { n: number }[];
  }>(pipeline);

  const now = Date.now();
  const items: ProductListItem[] = (res?.items ?? []).map((p) => ({
    id: p._id.toString(),
    slug: p.slug,
    name: p.name,
    categoryLabel: p.categoryLabel,
    imagePublicId: p.primaryImagePublicId,
    secondaryImagePublicId: p.secondaryImagePublicId,
    badge: p.isBestseller ? "Bestseller" : p.isNewArrival ? "New" : undefined,
    mrp: p.minMrp,
    selling: p.minSelling,
    ratingAverage: p.ratingAverage ?? 0,
    ratingCount: p.ratingCount ?? 0,
    madeToOrder: !!p.isMadeToOrderAvailable,
    isNew: !!p.publishedAt && now - p.publishedAt.getTime() < NEW_WINDOW_MS,
  }));
  const total = res?.total[0]?.n ?? 0;
  return { items, total, page, pageSize: limit, totalPages: Math.ceil(total / limit) };
}

/** Filter options built only from PUBLISHED products' ACTIVE variants. */
export async function getFacets(): Promise<Facets> {
  await connectToDatabase();
  const [variantAgg, productAgg] = await Promise.all([
    ProductVariantModel.aggregate<{
      sizes: string[];
      colors: { name: string; hex?: string }[];
      min: number;
      max: number;
    }>([
      { $match: { status: "ACTIVE" } },
      {
        $lookup: {
          from: "products",
          localField: "productId",
          foreignField: "_id",
          as: "p",
        },
      },
      { $match: { "p.status": "PUBLISHED" } },
      {
        $group: {
          _id: null,
          sizes: { $addToSet: "$size" },
          colors: { $addToSet: { name: "$color", hex: "$colorHex" } },
          min: { $min: "$price.selling" },
          max: { $max: "$price.selling" },
        },
      },
    ]),
    ProductModel.aggregate<{ fabrics: string[]; occasions: string[][] }>([
      { $match: { status: "PUBLISHED" } },
      {
        $group: {
          _id: null,
          fabrics: { $addToSet: "$fabric" },
          occasions: { $addToSet: "$occasion" },
        },
      },
    ]),
  ]);

  const v = variantAgg[0];
  const p = productAgg[0];
  const order = (s: string) => {
    const i = (STANDARD_SIZES as readonly string[]).indexOf(s);
    return i === -1 ? 999 : i;
  };
  const colorsByName = new Map<string, { name: string; hex?: string }>();
  for (const c of v?.colors ?? []) {
    const existing = colorsByName.get(c.name);
    if (!existing || (!existing.hex && c.hex)) colorsByName.set(c.name, c);
  }
  return {
    sizes: (v?.sizes ?? []).sort((a, b) => order(a) - order(b) || a.localeCompare(b)),
    colors: [...colorsByName.values()].sort((a, b) => a.name.localeCompare(b.name)),
    fabrics: (p?.fabrics ?? []).filter(Boolean).sort(),
    occasions: [...new Set((p?.occasions ?? []).flat())].filter(Boolean).sort(),
    price: v ? { min: v.min, max: v.max } : null,
  };
}

export function toVariantDTO(v: {
  _id: Types.ObjectId;
  sku: string;
  size: string;
  color: string;
  colorHex?: string | null;
  price: { mrp: number; selling: number; taxRateBps?: number | null };
  status?: string | null;
  fulfillmentPolicy?: string | null;
  productionLeadDays?: number | null;
}): VariantDTO {
  return {
    id: v._id.toString(),
    sku: v.sku,
    size: v.size,
    color: v.color,
    colorHex: v.colorHex ?? undefined,
    mrp: v.price.mrp,
    selling: v.price.selling,
    taxRateBps: v.price.taxRateBps ?? 0,
    status: (v.status as "ACTIVE" | "INACTIVE") ?? "ACTIVE",
    fulfillmentPolicy: v.fulfillmentPolicy ?? "OWN_ONLY",
    productionLeadDays: v.productionLeadDays ?? undefined,
  };
}

export function toMediaDTO(m: {
  _id: Types.ObjectId;
  publicId: string;
  alt?: string | null;
  sortOrder?: number | null;
  variantId?: Types.ObjectId | null;
  width?: number | null;
  height?: number | null;
}): MediaDTO {
  return {
    id: m._id.toString(),
    publicId: m.publicId,
    alt: m.alt ?? "",
    sortOrder: m.sortOrder ?? 0,
    variantId: m.variantId?.toString(),
    width: m.width ?? undefined,
    height: m.height ?? undefined,
  };
}

async function buildDetail(
  product: NonNullable<Awaited<ReturnType<typeof findProductLean>>>,
  onlyActiveVariants: boolean,
): Promise<ProductDetail> {
  const [variants, media, cats] = await Promise.all([
    ProductVariantModel.find({
      productId: product._id,
      ...(onlyActiveVariants ? { status: "ACTIVE" } : {}),
    })
      .sort({ sortOrder: 1, createdAt: 1 })
      .lean(),
    ProductMediaModel.find({ productId: product._id }).sort({ sortOrder: 1 }).lean(),
    CategoryModel.find(
      { _id: { $in: product.categoryIds } },
      { name: 1, slug: 1 },
    ).lean(),
  ]);
  return {
    id: product._id.toString(),
    slug: product.slug,
    name: product.name,
    shortDescription: product.shortDescription ?? undefined,
    description: product.description ?? undefined,
    status: product.status as ProductDetail["status"],
    categories: cats.map((c) => ({ id: c._id.toString(), name: c.name, slug: c.slug })),
    tags: product.tags,
    subcategory: product.subcategory ?? undefined,
    pattern: product.pattern ?? undefined,
    fit: product.fit ?? undefined,
    isFeatured: !!product.isFeatured,
    isBestseller: !!product.isBestseller,
    isNewArrival: !!product.isNewArrival,
    fabric: product.fabric ?? undefined,
    workType: product.workType ?? undefined,
    occasion: product.occasion,
    careInstructions: product.careInstructions ?? undefined,
    isMadeToOrderAvailable: !!product.isMadeToOrderAvailable,
    ratingAverage: product.ratingAverage ?? 0,
    ratingCount: product.ratingCount ?? 0,
    seo: product.seo
      ? {
          title: product.seo.title ?? undefined,
          description: product.seo.description ?? undefined,
        }
      : undefined,
    variants: variants.map(toVariantDTO),
    media: media.map(toMediaDTO),
    publishedAt: product.publishedAt?.toISOString(),
  };
}

const findProductLean = (filter: Record<string, unknown>) =>
  ProductModel.findOne(filter).lean();

/** Storefront lookup: PUBLISHED only, ACTIVE variants only. */
export async function getPublishedProductBySlug(
  slug: string,
): Promise<ProductDetail | null> {
  await connectToDatabase();
  const product = await findProductLean({
    slug: slug.toLowerCase(),
    status: "PUBLISHED",
  });
  return product ? buildDetail(product, true) : null;
}

/** Admin lookup: any status, all variants. */
export async function getProductForAdmin(id: string): Promise<ProductDetail | null> {
  await connectToDatabase();
  const product = await findProductLean({ _id: toObjectId(id) });
  return product ? buildDetail(product, false) : null;
}

export async function listActiveCategories() {
  await connectToDatabase();
  const cats = await CategoryModel.find({ status: "ACTIVE" })
    .sort({ sortOrder: 1, name: 1 })
    .lean();
  return cats.map((c) => ({
    id: c._id.toString(),
    name: c.name,
    slug: c.slug,
    parentId: c.parentId?.toString() ?? null,
  }));
}

export async function listSimilarProducts(
  excludeId: string,
  categoryIds: string[],
  limit = 4,
): Promise<ProductListItem[]> {
  await connectToDatabase();
  const oid = toObjectId(excludeId);
  const catOids = categoryIds.map(toObjectId);
  const candidates = await ProductModel.find(
    {
      _id: { $ne: oid },
      status: "PUBLISHED",
      ...(catOids.length ? { categoryIds: { $in: catOids } } : {}),
    },
    { _id: 1 },
  )
    .sort({ isBestseller: -1, publishedAt: -1 })
    .limit(limit * 2)
    .lean();
  if (candidates.length === 0) return [];
  return (
    await listProducts(listQuerySchema.parse({ page: 1, limit }), {
      productIds: candidates.map((c) => c._id),
    })
  ).items;
}

export async function listActiveCollections() {
  await connectToDatabase();
  const cols = await CatalogueCollectionModel.find({ status: "ACTIVE" })
    .sort({ sortOrder: 1, name: 1 })
    .lean();
  return cols.map((c) => ({
    id: c._id.toString(),
    name: c.name,
    slug: c.slug,
    description: c.description ?? undefined,
    productCount: c.productIds.length,
  }));
}
