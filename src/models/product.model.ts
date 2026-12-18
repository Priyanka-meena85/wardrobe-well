import { Schema, type InferSchemaType, type Types } from "mongoose";
import { PRODUCT_STATUSES } from "@/modules/catalogue/constants";
import { SLUG_PATTERN, defineModel } from "./helpers";

/**
 * A product is the merchandising entity. Prices, SKUs and stock live on
 * ProductVariant; media will live in productMedia (Milestone 3).
 */
const productSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 160 },
    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      match: SLUG_PATTERN,
    },
    shortDescription: { type: String, trim: true, maxlength: 300 },
    description: { type: String, trim: true, maxlength: 10_000 },
    status: { type: String, enum: PRODUCT_STATUSES, required: true, default: "DRAFT" },
    categoryIds: {
      type: [{ type: Schema.Types.ObjectId, ref: "Category" }],
      default: [],
    },
    tags: { type: [{ type: String, trim: true, lowercase: true }], default: [] },

    /** Merchandising attributes shown on the product page and used by filters and the homepage. */
    subcategory: { type: String, trim: true, maxlength: 60 },
    pattern: { type: String, trim: true, maxlength: 60 },
    fit: { type: String, trim: true, maxlength: 60 },
    isFeatured: { type: Boolean, default: false },
    isBestseller: { type: Boolean, default: false },
    isNewArrival: { type: Boolean, default: false },

    fabric: { type: String, trim: true, maxlength: 80 },
    workType: { type: String, trim: true, maxlength: 80 },
    occasion: { type: [{ type: String, trim: true }], default: [] },
    careInstructions: { type: String, trim: true, maxlength: 1000 },
    isMadeToOrderAvailable: { type: Boolean, default: false },

    /** Cloudinary public ID of the primary image, denormalised for listing cards. */
    primaryImagePublicId: { type: String, trim: true },
    /** Second image (usually the back view), shown when a listing card is hovered. */
    secondaryImagePublicId: { type: String, trim: true },

    seo: {
      title: { type: String, trim: true, maxlength: 70 },
      description: { type: String, trim: true, maxlength: 160 },
    },
    /** Denormalised from approved reviews; recomputed by the review service. */
    ratingAverage: { type: Number, default: 0, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0, min: 0 },
    publishedAt: { type: Date },
    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true, collection: "products" },
);

productSchema.index({ slug: 1 }, { unique: true });
productSchema.index({ status: 1, categoryIds: 1 });
productSchema.index({ status: 1, publishedAt: -1 });
productSchema.index({ tags: 1 });
productSchema.index({ status: 1, isBestseller: 1, ratingCount: -1 });
productSchema.index({ status: 1, isNewArrival: 1, publishedAt: -1 });
productSchema.index({ status: 1, fabric: 1 });
productSchema.index({ status: 1, occasion: 1 });
productSchema.index(
  {
    name: "text",
    shortDescription: "text",
    tags: "text",
    fabric: "text",
    workType: "text",
  },
  {
    weights: { name: 10, tags: 5, fabric: 3, workType: 3, shortDescription: 1 },
    name: "product_text",
  },
);

export type Product = InferSchemaType<typeof productSchema> & { _id: Types.ObjectId };
export const ProductModel = defineModel<Product>("Product", productSchema);
