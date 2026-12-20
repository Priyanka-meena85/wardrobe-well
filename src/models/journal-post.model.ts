import { Schema, type InferSchemaType, type Types } from "mongoose";
import { SLUG_PATTERN, defineModel } from "./helpers";

const journalPostSchema = new Schema(
  {
    slug: { type: String, required: true, trim: true, lowercase: true, match: SLUG_PATTERN },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    excerpt: { type: String, required: true, trim: true, maxlength: 300 },
    category: { type: String, required: true, trim: true, maxlength: 60 },
    readMinutes: { type: Number, required: true, min: 1, max: 60 },
    paragraphs: { type: [String], default: [] },
    status: { type: String, enum: ["published", "draft"], default: "draft" },
    seo: {
      title: { type: String, trim: true, maxlength: 70 },
      description: { type: String, trim: true, maxlength: 160 },
    },
  },
  { timestamps: true, collection: "journalPosts" },
);

journalPostSchema.index({ slug: 1 }, { unique: true });
journalPostSchema.index({ status: 1, createdAt: -1 });

export type JournalPostDoc = InferSchemaType<typeof journalPostSchema> & {
  _id: Types.ObjectId;
};
export const JournalPostModel = defineModel<JournalPostDoc>("JournalPost", journalPostSchema);
