import { Schema, type InferSchemaType, type Types } from "mongoose";
import { defineModel } from "./helpers";

const schema = new Schema(
  {
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },
    variantId: { type: Schema.Types.ObjectId, ref: "ProductVariant", required: true },
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    notifiedAt: { type: Date },
  },
  { timestamps: true, collection: "backInStockRequests" },
);
schema.index({ email: 1, variantId: 1 }, { unique: true });
schema.index({ variantId: 1, notifiedAt: 1 });

export type BackInStockRequest = InferSchemaType<typeof schema> & { _id: Types.ObjectId };
export const BackInStockModel = defineModel<BackInStockRequest>(
  "BackInStockRequest",
  schema,
);
