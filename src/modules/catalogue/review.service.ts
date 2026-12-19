import "server-only";
import { AppError } from "@/lib/api/errors";
import { connectToDatabase } from "@/lib/db/mongoose";
import { ProductModel, ProductReviewModel } from "@/models";
import type { CurrentUser } from "@/modules/auth/dal";
import { toObjectId } from "./catalogue.service";
import type { ReviewInput } from "./schemas";
import type { FitSummary, ReviewDTO } from "./types";

/** Recompute the denormalised rating from APPROVED reviews only. */
export async function recomputeRating(productId: string) {
  const pid = toObjectId(productId);
  const [agg] = await ProductReviewModel.aggregate<{ avg: number; n: number }>([
    { $match: { productId: pid, status: "APPROVED" } },
    { $group: { _id: null, avg: { $avg: "$rating" }, n: { $sum: 1 } } },
  ]);
  await ProductModel.updateOne(
    { _id: pid },
    {
      $set: {
        ratingAverage: agg ? Math.round(agg.avg * 10) / 10 : 0,
        ratingCount: agg?.n ?? 0,
      },
    },
  );
}

export async function listApprovedReviews(productId: string, page = 1, limit = 10) {
  await connectToDatabase();
  const pid = toObjectId(productId);
  const filter = { productId: pid, status: "APPROVED" as const };
  const [rows, total] = await Promise.all([
    ProductReviewModel.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    ProductReviewModel.countDocuments(filter),
  ]);
  const items: ReviewDTO[] = rows.map((r) => ({
    id: r._id.toString(),
    authorName: r.authorName,
    rating: r.rating,
    title: r.title ?? undefined,
    body: r.body,
    verifiedPurchase: !!r.verifiedPurchase,
    createdAt: (r as unknown as { createdAt: Date }).createdAt.toISOString(),
    fit: r.fit as ReviewDTO["fit"],
  }));
  return { items, total, page, pageSize: limit };
}

/** Fit distribution across every APPROVED review that reported one, for a sizing-confidence signal. */
export async function getFitSummary(productId: string): Promise<FitSummary> {
  await connectToDatabase();
  const pid = toObjectId(productId);
  const rows = await ProductReviewModel.aggregate<{ _id: string; n: number }>([
    { $match: { productId: pid, status: "APPROVED", fit: { $exists: true } } },
    { $group: { _id: "$fit", n: { $sum: 1 } } },
  ]);
  const counts = Object.fromEntries(rows.map((r) => [r._id, r.n]));
  const small = counts.SMALL ?? 0;
  const trueToSize = counts.TRUE ?? 0;
  const large = counts.LARGE ?? 0;
  return { total: small + trueToSize + large, small, trueToSize, large };
}

/**
 * Customers can review published products. New reviews wait for moderation, and
 * verifiedPurchase stays false until the orders module can confirm a purchase.
 */
export async function submitReview(
  user: CurrentUser,
  productId: string,
  input: ReviewInput,
) {
  await connectToDatabase();
  const pid = toObjectId(productId);
  if (user.accountType !== "CUSTOMER")
    throw new AppError("FORBIDDEN", "Only customers can write reviews");
  if (!(await ProductModel.exists({ _id: pid, status: "PUBLISHED" }))) {
    throw new AppError("NOT_FOUND", "Product not found");
  }
  try {
    const doc = await ProductReviewModel.create({
      productId: pid,
      userId: toObjectId(user.id),
      authorName: user.name.split(" ")[0] ?? "Customer", // first name only on public pages
      rating: input.rating,
      title: input.title,
      body: input.body,
      fit: input.fit,
      status: "PENDING",
      verifiedPurchase: false,
    });
    return { id: doc._id.toString(), status: "PENDING" as const };
  } catch (e) {
    if ((e as { code?: number }).code === 11000) {
      throw new AppError("CONFLICT", "You have already reviewed this product");
    }
    throw e;
  }
}

export async function moderateReview(
  reviewId: string,
  status: "APPROVED" | "REJECTED",
  staffId: string,
) {
  await connectToDatabase();
  const review = await ProductReviewModel.findByIdAndUpdate(
    toObjectId(reviewId),
    { $set: { status, moderatedBy: toObjectId(staffId), moderatedAt: new Date() } },
    { returnDocument: "after" },
  ).lean();
  if (!review) throw new AppError("NOT_FOUND", "Review not found");
  await recomputeRating(review.productId.toString());
}

export async function listPendingReviews(limit = 50) {
  await connectToDatabase();
  const rows = await ProductReviewModel.find({ status: "PENDING" })
    .sort({ createdAt: 1 })
    .limit(limit)
    .lean();
  return rows.map((r) => ({
    id: r._id.toString(),
    productId: r.productId.toString(),
    authorName: r.authorName,
    rating: r.rating,
    title: r.title ?? undefined,
    body: r.body,
    verifiedPurchase: !!r.verifiedPurchase,
    createdAt: (r as unknown as { createdAt: Date }).createdAt.toISOString(),
  }));
}
