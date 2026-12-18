import "server-only";
import { AppError } from "@/lib/api/errors";
import { connectToDatabase } from "@/lib/db/mongoose";
import { ProductModel, WishlistModel } from "@/models";
import { listProducts, toObjectId } from "@/modules/catalogue/catalogue.service";
import { listQuerySchema } from "@/modules/catalogue/schemas";

const MAX_ITEMS = 200;

export async function getWishlistIds(userId: string): Promise<string[]> {
  await connectToDatabase();
  const w = await WishlistModel.findOne({ userId: toObjectId(userId) }).lean();
  return (w?.productIds ?? []).map(String);
}

/** Saved products that are still on sale, newest save first. */
export async function getWishlist(userId: string) {
  const ids = await getWishlistIds(userId);
  if (ids.length === 0) return { ids: [], items: [] };
  const res = await listProducts(listQuerySchema.parse({ limit: "48" }), {
    productIds: ids.map(toObjectId),
  });
  const order = new Map(ids.map((id, i) => [id, i]));
  const items = [...res.items].sort(
    (a, b) => (order.get(b.id) ?? 0) - (order.get(a.id) ?? 0),
  );
  return { ids, items };
}

export async function addToWishlist(userId: string, productId: string) {
  await connectToDatabase();
  const product = await ProductModel.exists({
    _id: toObjectId(productId),
    status: "PUBLISHED",
  });
  if (!product) throw new AppError("NOT_FOUND", "Product not found");
  const uid = toObjectId(userId);
  try {
    await WishlistModel.updateOne(
      { userId: uid },
      { $setOnInsert: { userId: uid } },
      { upsert: true },
    );
  } catch (e) {
    if ((e as { code?: number }).code !== 11000) throw e;
  }
  // $addToSet keeps it a set; the size guard stops unbounded growth.
  const r = await WishlistModel.updateOne(
    { userId: uid, [`productIds.${MAX_ITEMS - 1}`]: { $exists: false } },
    { $addToSet: { productIds: toObjectId(productId) } },
  );
  if (r.matchedCount !== 1) throw new AppError("CONFLICT", "Your wishlist is full");
}

export async function removeFromWishlist(userId: string, productId: string) {
  await connectToDatabase();
  await WishlistModel.updateOne(
    { userId: toObjectId(userId) },
    { $pull: { productIds: toObjectId(productId) } },
  );
}
