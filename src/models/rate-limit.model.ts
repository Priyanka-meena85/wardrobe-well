import { Schema, type InferSchemaType, type Types } from "mongoose";
import { defineModel } from "./helpers";

/** Fixed-window counters for public endpoints. Documents delete themselves when the window ends. */
const schema = new Schema(
  {
    key: { type: String, required: true, maxlength: 200 },
    windowStart: { type: Number, required: true },
    count: { type: Number, default: 0 },
    expiresAt: { type: Date, required: true },
  },
  { collection: "rateLimits" },
);
schema.index({ key: 1, windowStart: 1 }, { unique: true });
schema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export type RateLimit = InferSchemaType<typeof schema> & { _id: Types.ObjectId };
export const RateLimitModel = defineModel<RateLimit>("RateLimit", schema);
