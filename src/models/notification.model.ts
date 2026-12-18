import { Schema, type InferSchemaType, type Types } from "mongoose";
import { defineModel } from "./helpers";

/**
 * Outbox: every email or WhatsApp message is written here first, then sent by a worker with
 * retries. The unique key means the same event can never message a customer twice.
 */
const notificationSchema = new Schema(
  {
    channel: { type: String, enum: ["EMAIL", "WHATSAPP"], required: true },
    template: { type: String, required: true, maxlength: 60 },
    to: { type: String, required: true, maxlength: 254 },
    userId: { type: Schema.Types.ObjectId, ref: "User" },
    payload: { type: Schema.Types.Mixed, default: {} },
    /** Marketing messages are only ever created for subscribed people; transactional ones are not marketing. */
    kind: {
      type: String,
      enum: ["TRANSACTIONAL", "MARKETING"],
      default: "TRANSACTIONAL",
    },
    status: {
      type: String,
      enum: ["QUEUED", "PROCESSING", "SENT", "FAILED", "SKIPPED"],
      default: "QUEUED",
    },
    attempts: { type: Number, default: 0 },
    nextAttemptAt: { type: Date, default: () => new Date() },
    lockedAt: { type: Date },
    sentAt: { type: Date },
    providerId: { type: String },
    lastError: { type: String, maxlength: 400 },
    key: { type: String, required: true, maxlength: 160 },
  },
  { timestamps: true, collection: "notifications" },
);
notificationSchema.index({ key: 1 }, { unique: true });
notificationSchema.index({ status: 1, nextAttemptAt: 1 });
notificationSchema.index({ userId: 1, createdAt: -1 });

export type Notification = InferSchemaType<typeof notificationSchema> & {
  _id: Types.ObjectId;
};
export const NotificationModel = defineModel<Notification>(
  "Notification",
  notificationSchema,
);
