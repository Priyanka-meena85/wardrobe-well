import { Schema, type InferSchemaType, type Types } from "mongoose";
import { defineModel } from "./helpers";

/** COD confirmation OTP. Only a keyed hash is stored. */
const codSchema = new Schema(
  {
    orderId: { type: Schema.Types.ObjectId, ref: "Order", required: true },
    otpHash: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    attempts: { type: Number, default: 0 },
    sendCount: { type: Number, default: 1 },
    lastSentAt: { type: Date, required: true },
  },
  { timestamps: true, collection: "codChallenges" },
);
codSchema.index({ orderId: 1 }, { unique: true });
codSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 7 });

export type CodChallenge = InferSchemaType<typeof codSchema> & { _id: Types.ObjectId };
export const CodChallengeModel = defineModel<CodChallenge>("CodChallenge", codSchema);
