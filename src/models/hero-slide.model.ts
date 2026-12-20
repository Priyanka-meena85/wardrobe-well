import { Schema, type InferSchemaType, type Types } from "mongoose";
import { defineModel } from "./helpers";

const ctaSchema = new Schema(
  { label: { type: String, trim: true, maxlength: 60 }, href: { type: String, trim: true, maxlength: 300 } },
  { _id: false },
);

const heroSlideSchema = new Schema(
  {
    /** Cloudinary public ID, uploaded the same way product media is. */
    imagePublicId: { type: String, required: true, trim: true },
    alt: { type: String, required: true, trim: true, maxlength: 200 },
    eyebrow: { type: String, trim: true, maxlength: 80 },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    subtitle: { type: String, trim: true, maxlength: 300 },
    primaryCta: { type: ctaSchema, default: undefined },
    secondaryCta: { type: ctaSchema, default: undefined },
    sortOrder: { type: Number, default: 0 },
    status: { type: String, enum: ["active", "inactive"], default: "active" },
  },
  { timestamps: true, collection: "heroSlides" },
);

heroSlideSchema.index({ status: 1, sortOrder: 1 });

export type HeroSlideDoc = InferSchemaType<typeof heroSlideSchema> & { _id: Types.ObjectId };
export const HeroSlideModel = defineModel<HeroSlideDoc>("HeroSlide", heroSlideSchema);
