import { Schema, type InferSchemaType, type Types } from "mongoose";
import { FULFILLMENT_POLICIES, VARIANT_STATUSES } from "@/modules/catalogue/constants";
import { defineModel } from "./helpers";

const priceSchema = new Schema(
  {
    /** All amounts are integer paise (₹1 = 100). */
    mrp: { type: Number, required: true, min: 0, validate: Number.isInteger },
    selling: { type: Number, required: true, min: 0, validate: Number.isInteger },
    /** GST rate in basis points (5% = 500). Final tax rules to be confirmed with the accountant. */
    taxRateBps: { type: Number, min: 0, max: 10_000, default: 500 },
  },
  { _id: false },
);

const productVariantSchema = new Schema(
  {
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    sku: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      match: /^[A-Z0-9][A-Z0-9-]{2,39}$/,
    },
    size: { type: String, required: true, trim: true, maxlength: 20 },
    color: { type: String, required: true, trim: true, maxlength: 40 },
    colorHex: { type: String, trim: true, match: /^#[0-9a-fA-F]{6}$/ },
    price: { type: priceSchema, required: true },
    status: { type: String, enum: VARIANT_STATUSES, default: "ACTIVE" },
    fulfillmentPolicy: {
      type: String,
      enum: FULFILLMENT_POLICIES,
      required: true,
      default: "OWN_ONLY",
    },
    /** Only for policies that can use made-to-order production. */
    productionLeadDays: { type: Number, min: 1, max: 120 },
    weightGrams: { type: Number, min: 0 },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true, collection: "productVariants" },
);

productVariantSchema.path("price").validate(function (price: {
  mrp: number;
  selling: number;
}) {
  return price.selling <= price.mrp;
}, "Selling price cannot exceed MRP");

productVariantSchema.index({ sku: 1 }, { unique: true });
productVariantSchema.index({ productId: 1, color: 1, size: 1 }, { unique: true });
productVariantSchema.index({ productId: 1, status: 1, sortOrder: 1 });

export type ProductVariant = InferSchemaType<typeof productVariantSchema> & {
  _id: Types.ObjectId;
};
export const ProductVariantModel = defineModel<ProductVariant>(
  "ProductVariant",
  productVariantSchema,
);
