import { Schema, type InferSchemaType, type Types } from "mongoose";
import { PARTY_STATUSES } from "@/modules/inventory/constants";
import { defineModel } from "./helpers";

const warehouseSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    code: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      match: /^[A-Z0-9-]{2,20}$/,
    },
    city: { type: String, trim: true, maxlength: 80 },
    state: { type: String, trim: true, maxlength: 80 },
    pincode: { type: String, trim: true, match: /^[1-9][0-9]{5}$/ },
    status: { type: String, enum: PARTY_STATUSES, default: "ACTIVE" },
  },
  { timestamps: true, collection: "warehouses" },
);
warehouseSchema.index({ code: 1 }, { unique: true });

export type Warehouse = InferSchemaType<typeof warehouseSchema> & { _id: Types.ObjectId };
export const WarehouseModel = defineModel<Warehouse>("Warehouse", warehouseSchema);
