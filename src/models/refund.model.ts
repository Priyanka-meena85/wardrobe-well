import { Schema, type InferSchemaType, type Types } from "mongoose";
import { defineModel } from "./helpers";

const refundSchema = new Schema(
  {
    orderId: { type: Schema.Types.ObjectId, ref: "Order", required: true },
    paymentId: { type: Schema.Types.ObjectId, ref: "Payment" },
    amount: { type: Number, required: true, min: 1, validate: Number.isInteger },
    status: {
      type: String,
      enum: ["PENDING", "PROCESSED", "FAILED"],
      default: "PENDING",
    },
    reason: { type: String, maxlength: 300 },
    /** Same key twice never refunds twice. */
    idempotencyKey: { type: String, required: true },
    providerRefundId: { type: String },
    returnId: { type: Schema.Types.ObjectId, ref: "ReturnRequest" },
    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true, collection: "refunds" },
);
refundSchema.index({ idempotencyKey: 1 }, { unique: true });
refundSchema.index({ orderId: 1 });

export type Refund = InferSchemaType<typeof refundSchema> & { _id: Types.ObjectId };
export const RefundModel = defineModel<Refund>("Refund", refundSchema);
