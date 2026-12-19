import { z } from "zod";
import { SLUG_PATTERN } from "@/models/helpers";
import { FULFILLMENT_POLICIES, PRODUCT_STATUSES, VARIANT_STATUSES } from "./constants";

const csv = z
  .string()
  .optional()
  .transform((v) =>
    v
      ? v
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 20)
      : undefined,
  );

const rupees = z.coerce
  .number()
  .min(0)
  .max(10_000_000)
  .transform((r) => Math.round(r * 100));

export const SORT_OPTIONS = [
  "newest",
  "price-asc",
  "price-desc",
  "popular",
  "rating",
  "bestselling",
] as const;
export type SortOption = (typeof SORT_OPTIONS)[number];

/** Public listing query. Prices arrive in rupees and are converted to paise. */
export const listQuerySchema = z.object({
  category: z.string().regex(SLUG_PATTERN).optional(),
  collection: z.string().regex(SLUG_PATTERN).optional(),
  size: csv,
  color: csv,
  fabric: z.string().trim().max(80).optional(),
  occasion: z.string().trim().max(60).optional(),
  pattern: z.string().trim().max(60).optional(),
  madeToOrder: z.enum(["true", "false"]).optional(),
  onSale: z.enum(["true", "1"]).optional(),
  minPrice: rupees.optional(),
  maxPrice: rupees.optional(),
  q: z.string().trim().max(100).optional(),
  /** Homepage rails: restrict to flagged products. */
  flag: z.enum(["bestseller", "new", "featured"]).optional(),
  sort: z.enum(SORT_OPTIONS).optional(),
  page: z.coerce.number().int().min(1).max(500).default(1),
  limit: z.coerce.number().int().min(1).max(48).default(20),
});
export type ListQuery = z.infer<typeof listQuerySchema>;

const objectId = z.string().regex(/^[a-f0-9]{24}$/i, "Invalid id");

const seoSchema = z.object({
  title: z.string().trim().max(70).optional(),
  description: z.string().trim().max(160).optional(),
});

export const productInputSchema = z.object({
  name: z.string().trim().min(2).max(160),
  slug: z.string().trim().toLowerCase().regex(SLUG_PATTERN).max(120).optional(),
  shortDescription: z.string().trim().max(300).optional(),
  description: z.string().trim().max(10_000).optional(),
  categoryIds: z.array(objectId).max(10).default([]),
  tags: z.array(z.string().trim().toLowerCase().max(40)).max(30).default([]),
  subcategory: z.string().trim().max(60).optional(),
  pattern: z.string().trim().max(60).optional(),
  fit: z.string().trim().max(60).optional(),
  isFeatured: z.boolean().optional(),
  isBestseller: z.boolean().optional(),
  isNewArrival: z.boolean().optional(),
  fabric: z.string().trim().max(80).optional(),
  workType: z.string().trim().max(80).optional(),
  occasion: z.array(z.string().trim().toLowerCase().max(40)).max(10).default([]),
  careInstructions: z.string().trim().max(1000).optional(),
  isMadeToOrderAvailable: z.boolean().default(false),
  seo: seoSchema.optional(),
});
export type ProductInput = z.infer<typeof productInputSchema>;

export const productUpdateSchema = productInputSchema.partial();

export const statusChangeSchema = z.object({ status: z.enum(PRODUCT_STATUSES) });

const paise = z.number().int().min(0).max(1_000_000_000);

export const variantInputSchema = z
  .object({
    sku: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9][A-Z0-9-]{2,39}$/, "SKU: 3-40 letters, numbers, hyphens"),
    size: z.string().trim().min(1).max(20),
    color: z.string().trim().min(1).max(40),
    colorHex: z
      .string()
      .regex(/^#[0-9a-fA-F]{6}$/)
      .optional(),
    mrp: paise,
    selling: paise,
    taxRateBps: z.number().int().min(0).max(10_000).default(500),
    status: z.enum(VARIANT_STATUSES).default("ACTIVE"),
    fulfillmentPolicy: z.enum(FULFILLMENT_POLICIES).default("OWN_ONLY"),
    productionLeadDays: z.number().int().min(1).max(120).optional(),
  })
  .refine((v) => v.selling <= v.mrp, {
    message: "Selling price cannot exceed MRP",
    path: ["selling"],
  });
export type VariantInput = z.infer<typeof variantInputSchema>;

export const mediaInputSchema = z.object({
  publicId: z.string().regex(/^[A-Za-z0-9][A-Za-z0-9_\-/]{0,200}$/),
  alt: z.string().trim().max(200).default(""),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  variantId: objectId.optional(),
});
export type MediaInput = z.infer<typeof mediaInputSchema>;

export const mediaReorderSchema = z.object({ order: z.array(objectId).min(1).max(40) });

export const reviewInputSchema = z.object({
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().max(120).optional(),
  body: z.string().trim().min(10, "Write at least 10 characters").max(2000),
  fit: z.enum(["SMALL", "TRUE", "LARGE"]).optional(),
});
export type ReviewInput = z.infer<typeof reviewInputSchema>;

export const moderationSchema = z.object({ status: z.enum(["APPROVED", "REJECTED"]) });

export { objectId };
