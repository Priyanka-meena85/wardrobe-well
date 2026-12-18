import { Schema, type InferSchemaType, type Types } from "mongoose";
import { PARTY_STATUSES } from "@/modules/inventory/constants";
import { defineModel } from "./helpers";

const supplierSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    code: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      match: /^[A-Z0-9-]{2,20}$/,
    },
    contactName: { type: String, trim: true, maxlength: 120 },
    email: { type: String, trim: true, lowercase: true, maxlength: 254 },
    phone: { type: String, trim: true, match: /^\+[1-9]\d{7,14}$/ },
    status: { type: String, enum: PARTY_STATUSES, default: "ACTIVE" },
    /** Typical days from order to handover to our courier. */
    leadTimeDays: { type: Number, min: 0, max: 60, default: 3 },
    /**
     * Supplier stock older than this is treated as unknown and not sold,
     * so a supplier who stops updating cannot cause overselling.
     */
    stockFreshnessHours: { type: Number, min: 1, max: 24 * 14, default: 24 },
  },
  { timestamps: true, collection: "suppliers" },
);
supplierSchema.index({ code: 1 }, { unique: true });

export type Supplier = InferSchemaType<typeof supplierSchema> & { _id: Types.ObjectId };
export const SupplierModel = defineModel<Supplier>("Supplier", supplierSchema);
