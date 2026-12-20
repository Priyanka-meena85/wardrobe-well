import { Schema, type InferSchemaType, type Types } from "mongoose";
import { SLUG_PATTERN, defineModel } from "./helpers";

const sectionSchema = new Schema(
  {
    heading: { type: String, trim: true, maxlength: 160 },
    paragraphs: { type: [String], default: [] },
    bullets: { type: [String], default: undefined },
  },
  { _id: false },
);

const infoPageSchema = new Schema(
  {
    slug: { type: String, required: true, trim: true, lowercase: true, match: SLUG_PATTERN },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    eyebrow: { type: String, required: true, trim: true, maxlength: 80 },
    intro: { type: String, required: true, trim: true, maxlength: 400 },
    sections: { type: [sectionSchema], default: [] },
    /** Policy copy is a business decision; draft pages show a notice until confirmed. */
    status: { type: String, enum: ["published", "draft"], default: "draft" },
    seo: {
      title: { type: String, trim: true, maxlength: 70 },
      description: { type: String, trim: true, maxlength: 160 },
    },
  },
  { timestamps: true, collection: "infoPages" },
);

infoPageSchema.index({ slug: 1 }, { unique: true });

export type InfoPageDoc = InferSchemaType<typeof infoPageSchema> & { _id: Types.ObjectId };
export const InfoPageModel = defineModel<InfoPageDoc>("InfoPage", infoPageSchema);
