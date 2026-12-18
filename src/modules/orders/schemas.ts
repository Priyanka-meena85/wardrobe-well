import { z } from "zod";
import { RETURN_REASONS, SHIPMENT_STATUSES, STATE_NAMES } from "./constants";

export const objectId = z.string().regex(/^[a-f0-9]{24}$/i, "Invalid id");

export const addressSchema = z.object({
  name: z.string().trim().min(2).max(120),
  phone: z
    .string()
    .trim()
    .transform((v) => v.replace(/[\s-]/g, ""))
    .transform((v) => (/^[6-9]\d{9}$/.test(v) ? `+91${v}` : v))
    .pipe(
      z.string().regex(/^\+91[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
    ),
  line1: z.string().trim().min(3).max(200),
  line2: z.string().trim().max(200).optional(),
  landmark: z.string().trim().max(120).optional(),
  city: z.string().trim().min(2).max(80),
  state: z.enum(STATE_NAMES as unknown as [string, ...string[]]),
  pincode: z
    .string()
    .trim()
    .regex(/^[1-9][0-9]{5}$/, "Enter a valid 6-digit pincode"),
  isDefault: z.boolean().optional(),
});

export const placeOrderSchema = z.object({
  addressId: objectId,
  paymentMethod: z.enum(["ONLINE", "COD"]),
  idempotencyKey: z.string().trim().min(8).max(80),
});

export const verifyPaymentSchema = z.object({
  providerOrderId: z.string().min(5).max(80),
  providerPaymentId: z.string().min(5).max(80),
  signature: z.string().regex(/^[a-f0-9]{64}$/i),
});
export const paymentFailureSchema = z.object({
  reason: z.string().trim().max(300).default("Payment was not completed"),
});

export const codVerifySchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Enter the 6-digit code"),
});
export const cancelSchema = z.object({
  reason: z.string().trim().min(3).max(300).default("Cancelled by customer"),
});

export const returnRequestSchema = z.object({
  requestType: z.enum(["RETURN", "EXCHANGE"]).default("RETURN"),
  exchangeSize: z.string().trim().max(30).optional(),
  items: z
    .array(
      z.object({
        itemId: objectId,
        quantity: z.number().int().min(1).max(20),
        reason: z.enum(RETURN_REASONS),
        comment: z.string().trim().max(500).optional(),
      }),
    )
    .min(1)
    .max(20),
});

export const shipSchema = z.object({
  carrier: z.string().trim().min(2).max(60),
  awb: z.string().trim().min(3).max(60),
  trackingUrl: z.string().url().max(300).optional(),
});
export const trackingEventSchema = z.object({
  status: z.enum(SHIPMENT_STATUSES),
  location: z.string().trim().max(120).optional(),
  note: z.string().trim().max(300).optional(),
});
export const adminCancelSchema = z.object({ reason: z.string().trim().min(3).max(300) });
export const adminRefundSchema = z.object({
  amount: z.number().int().min(1),
  reason: z.string().trim().min(3).max(300),
  idempotencyKey: z.string().trim().min(8).max(80),
});
export const returnDecisionSchema = z.object({
  action: z.enum(["approve", "reject", "receive"]),
  note: z.string().trim().max(500).optional(),
  restock: z.boolean().optional(),
});
