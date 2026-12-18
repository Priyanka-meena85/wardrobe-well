export const PRODUCT_STATUSES = ["DRAFT", "PUBLISHED", "ARCHIVED"] as const;
export type ProductStatus = (typeof PRODUCT_STATUSES)[number];

export const CATEGORY_STATUSES = ["ACTIVE", "HIDDEN"] as const;
export type CategoryStatus = (typeof CATEGORY_STATUSES)[number];

export const VARIANT_STATUSES = ["ACTIVE", "INACTIVE"] as const;
export type VariantStatus = (typeof VARIANT_STATUSES)[number];

/**
 * How a variant may be fulfilled. Resolved into concrete allocations by the
 * inventory module (Milestone 4); stored on the variant now so the catalogue
 * shape does not change later.
 */
export const FULFILLMENT_POLICIES = [
  "OWN_ONLY",
  "SUPPLIER_ONLY",
  "MADE_TO_ORDER_ONLY",
  "OWN_FIRST",
  "SUPPLIER_FIRST",
  "OWN_THEN_SUPPLIER",
  "CUSTOM_PRIORITY",
] as const;
export type FulfillmentPolicy = (typeof FULFILLMENT_POLICIES)[number];

export const INVENTORY_SOURCE_TYPES = ["OWN", "SUPPLIER", "MADE_TO_ORDER"] as const;
export type InventorySourceType = (typeof INVENTORY_SOURCE_TYPES)[number];

export const STANDARD_SIZES = ["XS", "S", "M", "L", "XL", "XXL", "3XL", "FREE"] as const;
