import { Schema, type InferSchemaType, type Types } from "mongoose";
import { defineModel } from "./helpers";

const paymentSchema = new Schema(
  {
    orderId: { type: Schema.Types.ObjectId, ref: "Order", required: true },
    provider: { type: String, enum: ["RAZORPAY", "COD"], required: true },
    providerOrderId: { type: String },
    providerPaymentId: { type: String },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: "INR" },
    status: {
      type: String,
      enum: ["CREATED", "CAPTURED", "FAILED", "COLLECTED"],
      default: "CREATED",
    },
    failureReason: { type: String, maxlength: 300 },
    capturedAt: { type: Date },
  },
  { timestamps: true, collection: "payments" },
);
paymentSchema.index({ orderId: 1 });
paymentSchema.index(
  { providerOrderId: 1 },
  { unique: true, partialFilterExpression: { providerOrderId: { $type: "string" } } },
);
paymentSchema.index(
  { providerPaymentId: 1 },
  { unique: true, partialFilterExpression: { providerPaymentId: { $type: "string" } } },
);

export type Payment = InferSchemaType<typeof paymentSchema> & { _id: Types.ObjectId };
export const PaymentModel = defineModel<Payment>("Payment", paymentSchema);

/** Every webhook event is recorded once; replays are acknowledged and ignored. */
const webhookEventSchema = new Schema(
  {
    provider: { type: String, required: true },
    eventId: { type: String, required: true },
    type: { type: String },
    processedAt: { type: Date },
    outcome: { type: String, maxlength: 200 },
  },
  { timestamps: true, collection: "webhookEvents" },
);
webhookEventSchema.index({ provider: 1, eventId: 1 }, { unique: true });
webhookEventSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 90 });
export const WebhookEventModel = defineModel<{
  _id: Types.ObjectId;
  provider: string;
  eventId: string;
  type?: string;
  processedAt?: Date;
  outcome?: string;
}>("WebhookEvent", webhookEventSchema);
