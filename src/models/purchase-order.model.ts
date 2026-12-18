import { Schema, type InferSchemaType, type Types } from "mongoose";
import { PO_STATUSES } from "@/modules/inventory/constants";
import { defineModel } from "./helpers";

const lineSchema = new Schema(
  {
    variantId: { type: Schema.Types.ObjectId, ref: "ProductVariant", required: true },
    sku: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1, validate: Number.isInteger },
    receivedQuantity: { type: Number, default: 0, min: 0, validate: Number.isInteger },
    /** Paise per unit. */
    unitCost: { type: Number, required: true, min: 0, validate: Number.isInteger },
  },
  { _id: true },
);

const purchaseOrderSchema = new Schema(
  {
    poNumber: { type: String, required: true },
    supplierId: { type: Schema.Types.ObjectId, ref: "Supplier", required: true },
    warehouseId: { type: Schema.Types.ObjectId, ref: "Warehouse", required: true },
    status: { type: String, enum: PO_STATUSES, default: "DRAFT" },
    lines: { type: [lineSchema], validate: (v: unknown[]) => v.length > 0 },
    notes: { type: String, trim: true, maxlength: 1000 },
    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
    sentAt: { type: Date },
    /** Entered by the supplier when goods leave their premises. */
    dispatch: {
      type: new Schema(
        {
          carrier: { type: String, trim: true, maxlength: 60 },
          awb: { type: String, trim: true, maxlength: 60 },
          note: { type: String, trim: true, maxlength: 300 },
          at: { type: Date },
        },
        { _id: false },
      ),
    },
  },
  { timestamps: true, collection: "purchaseOrders" },
);
purchaseOrderSchema.index({ poNumber: 1 }, { unique: true });
purchaseOrderSchema.index({ supplierId: 1, status: 1, createdAt: -1 });

export type PurchaseOrder = InferSchemaType<typeof purchaseOrderSchema> & {
  _id: Types.ObjectId;
};
export const PurchaseOrderModel = defineModel<PurchaseOrder>(
  "PurchaseOrder",
  purchaseOrderSchema,
);
