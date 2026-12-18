import "server-only";
import mongoose from "mongoose";
import { z } from "zod";
import { AppError } from "@/lib/api/errors";
import { connectToDatabase } from "@/lib/db/mongoose";
import { CouponModel, CouponRedemptionModel } from "@/models";
import { toObjectId } from "@/modules/catalogue/catalogue.service";
import { COUPON_STATUSES, COUPON_TYPES } from "./constants";
import type { CouponRule } from "./pricing";

const couponBase = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{3,20}$/, "3-20 letters or numbers"),
  description: z.string().trim().max(200).optional(),
  type: z.enum(COUPON_TYPES),
  value: z.number().int().min(1),
  minSubtotal: z.number().int().min(0).optional(),
  maxDiscount: z.number().int().min(1).optional(),
  startsAt: z.coerce.date().optional(),
  endsAt: z.coerce.date().optional(),
  usageLimit: z.number().int().min(1).optional(),
  perUserLimit: z.number().int().min(1).max(100).optional(),
  status: z.enum(COUPON_STATUSES).optional(),
});

export const couponInputSchema = couponBase
  .refine((c) => c.type !== "PERCENT" || c.value <= 9_000, {
    message: "Percentage cannot exceed 90%",
    path: ["value"],
  })
  .refine((c) => !c.startsAt || !c.endsAt || c.endsAt > c.startsAt, {
    message: "End must be after start",
    path: ["endsAt"],
  });
export const couponUpdateSchema = couponBase.partial();

const toRule = (c: {
  code: string;
  type: "PERCENT" | "FIXED";
  value: number;
  minSubtotal?: number | null;
  maxDiscount?: number | null;
}): CouponRule => ({
  code: c.code,
  type: c.type,
  value: c.value,
  minSubtotal: c.minSubtotal ?? undefined,
  maxDiscount: c.maxDiscount ?? undefined,
});

/**
 * Checks everything about a code that does not depend on the bag total.
 * The message is shown to the customer, so it never reveals more than needed.
 */
export async function lookupCoupon(code: string, userId?: string, now = new Date()) {
  await connectToDatabase();
  const c = await CouponModel.findOne({ code: code.trim().toUpperCase() }).lean();
  const invalid = () => new AppError("VALIDATION_ERROR", "This coupon code is not valid");
  if (!c || c.status !== "ACTIVE") throw invalid();
  if (c.startsAt && c.startsAt > now) throw invalid();
  if (c.endsAt && c.endsAt < now)
    throw new AppError("VALIDATION_ERROR", "This coupon has expired");
  if (c.usageLimit && c.usedCount >= c.usageLimit) {
    throw new AppError("VALIDATION_ERROR", "This coupon has been fully claimed");
  }
  if (userId) {
    const used = await CouponRedemptionModel.countDocuments({
      couponId: c._id,
      userId: toObjectId(userId),
    });
    if (used >= (c.perUserLimit ?? 1)) {
      throw new AppError("VALIDATION_ERROR", "You have already used this coupon");
    }
  }
  return { id: String(c._id), rule: toRule(c) };
}

/**
 * Counts the coupon as used by an order. Idempotent per (coupon, order) and safe against
 * the last redemption being claimed twice: the limit is enforced inside the same atomic update.
 */
export async function redeemCoupon(input: {
  code: string;
  userId: string;
  orderRef: string;
  discount: number;
}) {
  await connectToDatabase();
  const coupon = await CouponModel.findOne({
    code: input.code.trim().toUpperCase(),
  }).lean();
  if (!coupon) throw new AppError("VALIDATION_ERROR", "This coupon code is not valid");
  // Already counted for this order? Done. Checked first because a duplicate-key error
  // inside a transaction would abort it.
  const key = { couponId: coupon._id, orderRef: input.orderRef };
  if (await CouponRedemptionModel.exists(key)) return { redeemed: false };
  try {
    return await mongoose.connection.transaction(async (session) => {
      await CouponRedemptionModel.create(
        [{ ...key, userId: toObjectId(input.userId), discount: input.discount }],
        { session },
      );
      const used = await CouponRedemptionModel.countDocuments(
        { couponId: coupon._id, userId: toObjectId(input.userId) },
        { session },
      );
      if (used > (coupon.perUserLimit ?? 1))
        throw new AppError("CONFLICT", "You have already used this coupon");
      const bumped = await CouponModel.findOneAndUpdate(
        {
          _id: coupon._id,
          status: "ACTIVE",
          $expr: {
            $or: [
              { $eq: [{ $ifNull: ["$usageLimit", null] }, null] },
              { $lt: ["$usedCount", "$usageLimit"] },
            ],
          },
        },
        { $inc: { usedCount: 1 } },
        { session },
      ).lean();
      if (!bumped) throw new AppError("CONFLICT", "This coupon has been fully claimed");
      return { redeemed: true };
    });
  } catch (e) {
    // A concurrent identical request won the unique key: same order, counted once.
    if ((e as { code?: number }).code === 11000) return { redeemed: false };
    throw e;
  }
}

/** Give a redemption back (order cancelled or payment failed). Safe to call twice. */
export async function releaseCouponRedemption(code: string, orderRef: string) {
  await connectToDatabase();
  const coupon = await CouponModel.findOne({ code: code.trim().toUpperCase() }).lean();
  if (!coupon) return false;
  return mongoose.connection.transaction(async (session) => {
    const del = await CouponRedemptionModel.deleteOne(
      { couponId: coupon._id, orderRef },
      { session },
    );
    if (del.deletedCount !== 1) return false;
    await CouponModel.updateOne(
      { _id: coupon._id, usedCount: { $gt: 0 } },
      { $inc: { usedCount: -1 } },
      { session },
    );
    return true;
  });
}

export async function listCoupons() {
  await connectToDatabase();
  const rows = await CouponModel.find().sort({ createdAt: -1 }).limit(200).lean();
  return rows.map((c) => ({ ...c, id: String(c._id), _id: undefined }));
}

export async function createCoupon(input: z.infer<typeof couponInputSchema>) {
  await connectToDatabase();
  try {
    const doc = await CouponModel.create(input);
    return { id: String(doc._id) };
  } catch (e) {
    if ((e as { code?: number }).code === 11000)
      throw new AppError("CONFLICT", "A coupon with that code already exists");
    throw e;
  }
}

export async function updateCoupon(
  id: string,
  input: z.infer<typeof couponUpdateSchema>,
) {
  await connectToDatabase();
  const { code: _code, ...safe } = input; // codes are permanent so past orders stay traceable
  void _code;
  const r = await CouponModel.findByIdAndUpdate(
    toObjectId(id),
    { $set: safe },
    { returnDocument: "after" },
  ).lean();
  if (!r) throw new AppError("NOT_FOUND", "Coupon not found");
  return { id };
}
