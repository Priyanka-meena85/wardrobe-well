import { z } from "zod";
import { PARTY_STATUSES, PO_STATUSES, PRODUCTION_STATUSES } from "./constants";

const objectId = z.string().regex(/^[a-f0-9]{24}$/i, "Invalid id");
const code = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9-]{2,20}$/, "2-20 letters, numbers or hyphens");
const paise = z.number().int().min(0).max(100_000_000);

export const warehouseInputSchema = z.object({
  name: z.string().trim().min(2).max(120),
  code,
  city: z.string().trim().max(80).optional(),
  state: z.string().trim().max(80).optional(),
  pincode: z
    .string()
    .trim()
    .regex(/^[1-9][0-9]{5}$/, "6-digit pincode")
    .optional(),
  status: z.enum(PARTY_STATUSES).optional(),
});
export const warehouseUpdateSchema = warehouseInputSchema.partial();

export const supplierInputSchema = z.object({
  name: z.string().trim().min(2).max(120),
  code,
  contactName: z.string().trim().max(120).optional(),
  email: z.string().trim().toLowerCase().email().max(254).optional(),
  phone: z
    .string()
    .trim()
    .regex(/^\+[1-9]\d{7,14}$/, "Use +91XXXXXXXXXX format")
    .optional(),
  status: z.enum(PARTY_STATUSES).optional(),
  leadTimeDays: z.number().int().min(0).max(60).optional(),
  stockFreshnessHours: z.number().int().min(1).max(336).optional(),
});
export const supplierUpdateSchema = supplierInputSchema.partial();

export const adjustStockSchema = z.object({
  variantId: objectId,
  warehouseId: objectId,
  delta: z
    .number()
    .int()
    .min(-100_000)
    .max(100_000)
    .refine((n) => n !== 0, "Cannot be zero"),
  reason: z.string().trim().min(3, "Give a reason").max(300),
});

export const mapSupplierVariantSchema = z.object({
  variantId: objectId,
  unitCost: paise.optional(),
});

export const stockListQuerySchema = z.object({
  sku: z.string().trim().max(40).optional(),
  lowOnly: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v === "true"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(30),
});

export const supplierStockUpdateSchema = z.object({
  items: z
    .array(
      z.object({
        sku: z.string().trim().toUpperCase().min(3).max(40),
        quantity: z.number().int().min(0).max(100_000),
      }),
    )
    .min(1)
    .max(500),
});

export const purchaseOrderInputSchema = z.object({
  supplierId: objectId,
  warehouseId: objectId,
  notes: z.string().trim().max(1000).optional(),
  lines: z
    .array(
      z.object({
        variantId: objectId,
        quantity: z.number().int().min(1).max(100_000),
        unitCost: paise,
      }),
    )
    .min(1)
    .max(100),
});

export const receiveSchema = z.object({
  receipts: z
    .array(z.object({ lineId: objectId, quantity: z.number().int().min(1).max(100_000) }))
    .min(1),
});

export const poListQuerySchema = z.object({
  status: z.enum(PO_STATUSES).optional(),
  page: z.coerce.number().int().min(1).default(1),
});

export const productionStatusSchema = z.object({ status: z.enum(PRODUCTION_STATUSES) });
export const productionListQuerySchema = z.object({
  status: z.enum(PRODUCTION_STATUSES).optional(),
  page: z.coerce.number().int().min(1).default(1),
});

export const availabilityQuerySchema = z.object({
  variantIds: z
    .string()
    .transform((v) =>
      v
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    )
    .pipe(z.array(objectId).min(1).max(50)),
});
