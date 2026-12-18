import { Schema, type InferSchemaType, type Types } from "mongoose";
import { CATEGORY_STATUSES } from "@/modules/catalogue/constants";
import { SLUG_PATTERN, defineModel } from "./helpers";

const categorySchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      match: SLUG_PATTERN,
    },
    parentId: { type: Schema.Types.ObjectId, ref: "Category", default: null },
    description: { type: String, trim: true, maxlength: 2000 },
    /** Cloudinary public ID of the category image. */
    imagePublicId: { type: String, trim: true },
    sortOrder: { type: Number, default: 0 },
    status: { type: String, enum: CATEGORY_STATUSES, default: "ACTIVE" },
    seo: {
      title: { type: String, trim: true, maxlength: 70 },
      description: { type: String, trim: true, maxlength: 160 },
    },
  },
  { timestamps: true, collection: "categories" },
);

categorySchema.index({ slug: 1 }, { unique: true });
categorySchema.index({ parentId: 1, sortOrder: 1 });

export type Category = InferSchemaType<typeof categorySchema> & { _id: Types.ObjectId };
export const CategoryModel = defineModel<Category>("Category", categorySchema);
