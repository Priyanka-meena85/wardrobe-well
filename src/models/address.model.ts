import { Schema, type InferSchemaType, type Types } from "mongoose";
import { defineModel } from "./helpers";

const addressSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    phone: { type: String, required: true, trim: true, match: /^\+91[6-9]\d{9}$/ },
    line1: { type: String, required: true, trim: true, maxlength: 200 },
    line2: { type: String, trim: true, maxlength: 200 },
    landmark: { type: String, trim: true, maxlength: 120 },
    city: { type: String, required: true, trim: true, maxlength: 80 },
    state: { type: String, required: true, trim: true, maxlength: 80 },
    pincode: { type: String, required: true, match: /^[1-9][0-9]{5}$/ },
    isDefault: { type: Boolean, default: false },
  },
  { timestamps: true, collection: "addresses" },
);
addressSchema.index({ userId: 1, createdAt: -1 });

export type Address = InferSchemaType<typeof addressSchema> & { _id: Types.ObjectId };
export const AddressModel = defineModel<Address>("Address", addressSchema);
