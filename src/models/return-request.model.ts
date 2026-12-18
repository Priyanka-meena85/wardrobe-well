import { Schema, type InferSchemaType, type Types } from "mongoose";
import { RETURN_REASONS, RETURN_STATUSES } from "@/modules/orders/constants";
import { defineModel } from "./helpers";

const returnSchema = new Schema(
  {
    orderId: { type: Schema.Types.ObjectId, ref: "Order", required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    items: {
      type: [
        new Schema(
          {
            itemId: { type: Schema.Types.ObjectId, required: true },
            variantId: { type: Schema.Types.ObjectId, required: true },
            quantity: { type: Number, required: true, min: 1 },
            reason: { type: String, enum: RETURN_REASONS, required: true },
            comment: { type: String, maxlength: 500 },
          },
          { _id: false },
        ),
      ],
      validate: (v: unknown[]) => v.length > 0,
    },
    status: { type: String, enum: RETURN_STATUSES, default: "REQUESTED" },
    requestType: { type: String, enum: ["RETURN", "EXCHANGE"], default: "RETURN" },
    exchangeSize: { type: String, trim: true, maxlength: 30 },
    refundAmount: { type: Number, min: 0 },
    restock: { type: Boolean, default: false },
    staffNote: { type: String, maxlength: 500 },
  },
  { timestamps: true, collection: "returnRequests" },
);
returnSchema.index({ orderId: 1 });
returnSchema.index({ status: 1, createdAt: -1 });

export type ReturnRequest = InferSchemaType<typeof returnSchema> & {
  _id: Types.ObjectId;
};
export const ReturnRequestModel = defineModel<ReturnRequest>(
  "ReturnRequest",
  returnSchema,
);
