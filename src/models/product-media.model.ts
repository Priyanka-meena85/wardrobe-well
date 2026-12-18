import { Schema, type InferSchemaType, type Types } from "mongoose";
import { defineModel } from "./helpers";

export const MEDIA_TYPES = ["IMAGE", "VIDEO"] as const;

const productMediaSchema = new Schema(
  {
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    /** Optional: tie an image to a colour variant. */
    variantId: { type: Schema.Types.ObjectId, ref: "ProductVariant" },
    type: { type: String, enum: MEDIA_TYPES, default: "IMAGE" },
    /** Cloudinary public ID (e.g. wardrobewell/products/abc123) or local /images/... asset path. */
    publicId: {
      type: String,
      required: true,
      trim: true,
      match:
        /^(?:\/images\/[A-Za-z0-9_\-/]+\.(?:jpg|jpeg|png|webp|avif)|[A-Za-z0-9][A-Za-z0-9_\-/]{0,200})$/,
    },
    alt: { type: String, trim: true, maxlength: 200, default: "" },
    sortOrder: { type: Number, default: 0 },
    width: { type: Number, min: 1 },
    height: { type: Number, min: 1 },
  },
  { timestamps: true, collection: "productMedia" },
);

productMediaSchema.index({ productId: 1, sortOrder: 1 });
productMediaSchema.index({ productId: 1, publicId: 1 }, { unique: true });

export type ProductMedia = InferSchemaType<typeof productMediaSchema> & {
  _id: Types.ObjectId;
};
export const ProductMediaModel = defineModel<ProductMedia>(
  "ProductMedia",
  productMediaSchema,
);
