import { Schema, type InferSchemaType, type Types } from "mongoose";
import { defineModel } from "./helpers";

export const REVIEW_STATUSES = ["PENDING", "APPROVED", "REJECTED"] as const;
export const FIT_VALUES = ["SMALL", "TRUE", "LARGE"] as const;

const productReviewSchema = new Schema(
  {
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    /** Snapshot so the review survives a rename or account deletion. */
    authorName: { type: String, required: true, trim: true, maxlength: 120 },
    rating: { type: Number, required: true, min: 1, max: 5, validate: Number.isInteger },
    title: { type: String, trim: true, maxlength: 120 },
    body: { type: String, required: true, trim: true, minlength: 10, maxlength: 2000 },
    /** Optional: how the garment fit, so shoppers get a sizing-confidence signal. */
    fit: { type: String, enum: FIT_VALUES },
    status: { type: String, enum: REVIEW_STATUSES, default: "PENDING" },
    /** Set true by the orders module (Milestone 6) when the author bought this product. */
    verifiedPurchase: { type: Boolean, default: false },
    moderatedBy: { type: Schema.Types.ObjectId, ref: "User" },
    moderatedAt: { type: Date },
  },
  { timestamps: true, collection: "productReviews" },
);

// One review per customer per product.
productReviewSchema.index({ productId: 1, userId: 1 }, { unique: true });
productReviewSchema.index({ productId: 1, status: 1, createdAt: -1 });
productReviewSchema.index({ status: 1, createdAt: -1 });

export type ProductReview = InferSchemaType<typeof productReviewSchema> & {
  _id: Types.ObjectId;
};
export const ProductReviewModel = defineModel<ProductReview>(
  "ProductReview",
  productReviewSchema,
);
