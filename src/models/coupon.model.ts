import { Schema, type InferSchemaType, type Types } from "mongoose";
import { COUPON_STATUSES, COUPON_TYPES } from "@/modules/pricing/constants";
import { defineModel } from "./helpers";

const couponSchema = new Schema(
  {
    code: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      match: /^[A-Z0-9]{3,20}$/,
    },
    description: { type: String, trim: true, maxlength: 200 },
    type: { type: String, enum: COUPON_TYPES, required: true },
    /** PERCENT: basis points. FIXED: paise. */
    value: { type: Number, required: true, min: 1, validate: Number.isInteger },
    minSubtotal: { type: Number, min: 0 },
    maxDiscount: { type: Number, min: 1 },
    startsAt: { type: Date },
    endsAt: { type: Date },
    /** Total redemptions allowed across everyone. */
    usageLimit: { type: Number, min: 1 },
    perUserLimit: { type: Number, min: 1, default: 1 },
    usedCount: { type: Number, default: 0, min: 0 },
    status: { type: String, enum: COUPON_STATUSES, default: "ACTIVE" },
  },
  { timestamps: true, collection: "coupons" },
);
couponSchema.index({ code: 1 }, { unique: true });

export type Coupon = InferSchemaType<typeof couponSchema> & { _id: Types.ObjectId };
export const CouponModel = defineModel<Coupon>("Coupon", couponSchema);
