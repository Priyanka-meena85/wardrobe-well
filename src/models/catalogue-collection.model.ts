import { Schema, type InferSchemaType, type Types } from "mongoose";
import { SLUG_PATTERN, defineModel } from "./helpers";

const catalogueCollectionSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      match: SLUG_PATTERN,
    },
    description: { type: String, trim: true, maxlength: 2000 },
    productIds: { type: [{ type: Schema.Types.ObjectId, ref: "Product" }], default: [] },
    status: { type: String, enum: ["ACTIVE", "HIDDEN"], default: "ACTIVE" },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true, collection: "collections" },
);

catalogueCollectionSchema.index({ slug: 1 }, { unique: true });
catalogueCollectionSchema.index({ productIds: 1 });

export type CatalogueCollection = InferSchemaType<typeof catalogueCollectionSchema> & {
  _id: Types.ObjectId;
};
export const CatalogueCollectionModel = defineModel<CatalogueCollection>(
  "CatalogueCollection",
  catalogueCollectionSchema,
);
