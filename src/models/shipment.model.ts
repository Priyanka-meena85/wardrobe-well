import { Schema, type InferSchemaType, type Types } from "mongoose";
import { SHIPMENT_STATUSES } from "@/modules/orders/constants";
import { defineModel } from "./helpers";

const shipmentSchema = new Schema(
  {
    orderId: { type: Schema.Types.ObjectId, ref: "Order", required: true },
    carrier: { type: String, required: true, trim: true, maxlength: 60 },
    awb: { type: String, required: true, trim: true, maxlength: 60 },
    trackingUrl: { type: String, trim: true, maxlength: 300 },
    status: { type: String, enum: SHIPMENT_STATUSES, default: "CREATED" },
    events: {
      type: [
        new Schema(
          {
            status: String,
            location: String,
            note: String,
            at: { type: Date, default: Date.now },
          },
          { _id: false },
        ),
      ],
      default: [],
    },
    shippedAt: { type: Date },
    deliveredAt: { type: Date },
  },
  { timestamps: true, collection: "shipments" },
);
shipmentSchema.index({ orderId: 1 });
shipmentSchema.index({ carrier: 1, awb: 1 }, { unique: true });

export type Shipment = InferSchemaType<typeof shipmentSchema> & { _id: Types.ObjectId };
export const ShipmentModel = defineModel<Shipment>("Shipment", shipmentSchema);
