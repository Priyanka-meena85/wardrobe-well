import { Schema, type InferSchemaType, type Types } from "mongoose";
import { defineModel } from "./helpers";

/** One row per (coupon, order). The unique key makes redeeming idempotent. */
const redemptionSchema = new Schema(
  {
    couponId: { type: Schema.Types.ObjectId, ref: "Coupon", required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    orderRef: { type: String, required: true, maxlength: 80 },
    discount: { type: Number, required: true, min: 0 },
  },
  { timestamps: true, collection: "couponRedemptions" },
);
redemptionSchema.index({ couponId: 1, orderRef: 1 }, { unique: true });
redemptionSchema.index({ couponId: 1, userId: 1 });

export type CouponRedemption = InferSchemaType<typeof redemptionSchema> & {
  _id: Types.ObjectId;
};
export const CouponRedemptionModel = defineModel<CouponRedemption>(
  "CouponRedemption",
  redemptionSchema,
);
