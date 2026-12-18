import { Schema, type InferSchemaType, type Types } from "mongoose";
import { MOVEMENT_TYPES } from "@/modules/inventory/constants";
import { defineModel } from "./helpers";

/** Append-only audit ledger. Rows are never edited or deleted. */
const inventoryMovementSchema = new Schema(
  {
    variantId: { type: Schema.Types.ObjectId, ref: "ProductVariant", required: true },
    balanceId: { type: Schema.Types.ObjectId, ref: "InventoryBalance", required: true },
    type: { type: String, enum: MOVEMENT_TYPES, required: true },
    /** Change to onHand and to reserved produced by this movement. */
    deltaOnHand: { type: Number, required: true, default: 0 },
    deltaReserved: { type: Number, required: true, default: 0 },
    onHandAfter: { type: Number, required: true },
    reservedAfter: { type: Number, required: true },
    reason: { type: String, trim: true, maxlength: 300 },
    actorId: { type: Schema.Types.ObjectId, ref: "User" },
    referenceType: { type: String, trim: true, maxlength: 40 },
    referenceId: { type: String, trim: true, maxlength: 80 },
  },
  { timestamps: { createdAt: true, updatedAt: false }, collection: "inventoryMovements" },
);

const IMMUTABLE = "Inventory movements are append-only";
for (const op of [
  "updateOne",
  "updateMany",
  "findOneAndUpdate",
  "findOneAndReplace",
  "replaceOne",
  "deleteOne",
  "deleteMany",
  "findOneAndDelete",
] as const) {
  inventoryMovementSchema.pre(op, function () {
    // Test cleanup may truncate; production code paths never do.
    if (process.env.NODE_ENV === "test" && (op === "deleteMany" || op === "deleteOne"))
      return;
    throw new Error(IMMUTABLE);
  });
}

inventoryMovementSchema.index({ balanceId: 1, createdAt: -1 });
inventoryMovementSchema.index({ variantId: 1, createdAt: -1 });
inventoryMovementSchema.index({ referenceType: 1, referenceId: 1 });

export type InventoryMovement = InferSchemaType<typeof inventoryMovementSchema> & {
  _id: Types.ObjectId;
};
export const InventoryMovementModel = defineModel<InventoryMovement>(
  "InventoryMovement",
  inventoryMovementSchema,
);
