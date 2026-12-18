import { Schema, type InferSchemaType, type Types } from "mongoose";
import { defineModel } from "./helpers";

const schema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    subject: { type: String, required: true, trim: true, maxlength: 150 },
    /** Plain text, paragraphs separated by a blank line. Escaped when rendered, so no script can slip in. */
    body: { type: String, required: true, maxlength: 5000 },
    ctaLabel: { type: String, trim: true, maxlength: 40 },
    ctaUrl: { type: String, trim: true, maxlength: 300 },
    status: { type: String, enum: ["DRAFT", "SENDING", "SENT"], default: "DRAFT" },
    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
    recipientCount: { type: Number, default: 0 },
    sentAt: { type: Date },
  },
  { timestamps: true, collection: "campaigns" },
);
schema.index({ createdAt: -1 });

export type Campaign = InferSchemaType<typeof schema> & { _id: Types.ObjectId };
export const CampaignModel = defineModel<Campaign>("Campaign", schema);
