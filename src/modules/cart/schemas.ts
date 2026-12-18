import { z } from "zod";
import { PRICING } from "@/modules/pricing/constants";

const objectId = z.string().regex(/^[a-f0-9]{24}$/i, "Invalid id");
const quantity = z.number().int().min(1).max(PRICING.maxQuantityPerLine);

export const customisationSchema = z
  .object({
    bust: z.string().trim().max(30).optional(),
    waist: z.string().trim().max(30).optional(),
    hips: z.string().trim().max(30).optional(),
    length: z.string().trim().max(30).optional(),
    shoulder: z.string().trim().max(30).optional(),
    note: z.string().trim().max(300).optional(),
  })
  .optional();

export const addItemSchema = z.object({
  variantId: objectId,
  quantity: quantity.default(1),
  customisation: customisationSchema,
});
export const setQuantitySchema = z.object({ quantity });
export const couponCodeSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{3,20}$/, "Enter a valid code"),
});
export const checkoutSchema = z.object({
  paymentMethod: z.enum(["ONLINE", "COD"]).default("ONLINE"),
});
export const wishlistAddSchema = z.object({ productId: objectId });
