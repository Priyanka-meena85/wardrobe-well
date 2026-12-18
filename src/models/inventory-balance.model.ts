import { Schema, type InferSchemaType, type Types } from "mongoose";
import { defineModel } from "./helpers";

/**
 * Stock of one variant at one place: a warehouse (OWN) or a supplier (SUPPLIER).
 * available = onHand - reserved. Both counters only change through conditional
 * atomic updates in the inventory service, never read-modify-write.
 */
const inventoryBalanceSchema = new Schema(
  {
    variantId: { type: Schema.Types.ObjectId, ref: "ProductVariant", required: true },
    sourceType: { type: String, enum: ["OWN", "SUPPLIER"], required: true },
    /** Exactly one of these is set, matching sourceType. */
    warehouseId: { type: Schema.Types.ObjectId, ref: "Warehouse" },
    supplierId: { type: Schema.Types.ObjectId, ref: "Supplier" },
    /** Stable string used for the unique key (warehouse or supplier id). */
    locationKey: { type: String, required: true },
    onHand: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
      validate: Number.isInteger,
    },
    reserved: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
      validate: Number.isInteger,
    },
    lowStockThreshold: { type: Number, min: 0, default: 2 },
    /** Supplier rows only: when the supplier last confirmed this quantity. */
    supplierSyncedAt: { type: Date },
    /** Supplier rows only: our purchase cost per unit in paise. */
    unitCost: { type: Number, min: 0, validate: Number.isInteger },
  },
  { timestamps: true, collection: "inventoryBalances" },
);

inventoryBalanceSchema.index(
  { variantId: 1, sourceType: 1, locationKey: 1 },
  { unique: true },
);
inventoryBalanceSchema.index({ supplierId: 1, variantId: 1 });
inventoryBalanceSchema.index({ warehouseId: 1 });

export type InventoryBalance = InferSchemaType<typeof inventoryBalanceSchema> & {
  _id: Types.ObjectId;
};
export const InventoryBalanceModel = defineModel<InventoryBalance>(
  "InventoryBalance",
  inventoryBalanceSchema,
);
