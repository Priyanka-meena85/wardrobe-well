import { Schema, type InferSchemaType, type Types } from "mongoose";
import { INVENTORY_SOURCE_TYPES } from "@/modules/catalogue/constants";
import { RESERVATION_STATUSES } from "@/modules/inventory/constants";
import { defineModel } from "./helpers";

const inventoryReservationSchema = new Schema(
  {
    variantId: { type: Schema.Types.ObjectId, ref: "ProductVariant", required: true },
    sourceType: { type: String, enum: INVENTORY_SOURCE_TYPES, required: true },
    /** Null for made-to-order: nothing is held, production is requested instead. */
    balanceId: { type: Schema.Types.ObjectId, ref: "InventoryBalance" },
    supplierId: { type: Schema.Types.ObjectId, ref: "Supplier" },
    quantity: { type: Number, required: true, min: 1, validate: Number.isInteger },
    status: { type: String, enum: RESERVATION_STATUSES, default: "ACTIVE" },
    expiresAt: { type: Date, required: true },
    /** What the hold is for: "checkout", "order", "cart" ... plus its id. */
    referenceType: { type: String, required: true, trim: true, maxlength: 40 },
    referenceId: { type: String, required: true, trim: true, maxlength: 80 },
    /** Same key twice returns the first result instead of reserving again. */
    idempotencyKey: { type: String, trim: true, maxlength: 120 },
    leadDays: { type: Number, min: 0 },
    settledAt: { type: Date },
  },
  { timestamps: true, collection: "inventoryReservations" },
);

inventoryReservationSchema.index({ referenceType: 1, referenceId: 1, status: 1 });
inventoryReservationSchema.index({ status: 1, expiresAt: 1 });
inventoryReservationSchema.index(
  { idempotencyKey: 1, variantId: 1, balanceId: 1 },
  {
    unique: true,
    // Only live holds count: once released or committed the same key may reserve again.
    partialFilterExpression: { idempotencyKey: { $type: "string" }, status: "ACTIVE" },
  },
);

export type InventoryReservation = InferSchemaType<typeof inventoryReservationSchema> & {
  _id: Types.ObjectId;
};
export const InventoryReservationModel = defineModel<InventoryReservation>(
  "InventoryReservation",
  inventoryReservationSchema,
);
