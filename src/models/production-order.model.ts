import { Schema, type InferSchemaType, type Types } from "mongoose";
import { PRODUCTION_STATUSES } from "@/modules/inventory/constants";
import { defineModel } from "./helpers";

/** A made-to-order job. Created when a made-to-order reservation is confirmed. */
const productionOrderSchema = new Schema(
  {
    variantId: { type: Schema.Types.ObjectId, ref: "ProductVariant", required: true },
    reservationId: { type: Schema.Types.ObjectId, ref: "InventoryReservation" },
    quantity: { type: Number, required: true, min: 1, validate: Number.isInteger },
    status: { type: String, enum: PRODUCTION_STATUSES, default: "REQUESTED" },
    leadDays: { type: Number, min: 0 },
    dueDate: { type: Date },
    referenceType: { type: String, trim: true, maxlength: 40 },
    referenceId: { type: String, trim: true, maxlength: 80 },
    notes: { type: String, trim: true, maxlength: 1000 },
    /** Measurements or customisation notes captured at checkout (Milestone 5/6). */
    customisation: { type: Schema.Types.Mixed },
    history: {
      type: [
        new Schema(
          {
            status: { type: String, enum: PRODUCTION_STATUSES, required: true },
            at: { type: Date, default: Date.now },
            by: { type: Schema.Types.ObjectId, ref: "User" },
          },
          { _id: false },
        ),
      ],
      default: [],
    },
  },
  { timestamps: true, collection: "productionOrders" },
);
productionOrderSchema.index({ status: 1, dueDate: 1 });
productionOrderSchema.index({ variantId: 1 });

export type ProductionOrder = InferSchemaType<typeof productionOrderSchema> & {
  _id: Types.ObjectId;
};
export const ProductionOrderModel = defineModel<ProductionOrder>(
  "ProductionOrder",
  productionOrderSchema,
);
