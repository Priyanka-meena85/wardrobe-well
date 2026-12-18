import type {
  FulfillmentPolicy,
  InventorySourceType,
} from "@/modules/catalogue/constants";

export const RESERVATION_STATUSES = [
  "ACTIVE",
  "COMMITTED",
  "RELEASED",
  "EXPIRED",
  "RETURNED", // sold, then cancelled: units went back on the shelf
] as const;
export type ReservationStatus = (typeof RESERVATION_STATUSES)[number];

export const MOVEMENT_TYPES = [
  "RECEIPT", // stock arrives (purchase order, opening stock)
  "ADJUSTMENT", // manual correction or stock-take
  "RESERVE",
  "RELEASE",
  "COMMIT", // stock leaves (shipped / handed over)
  "SUPPLIER_SYNC", // supplier-reported quantity
] as const;
export type MovementType = (typeof MOVEMENT_TYPES)[number];

export const PO_STATUSES = [
  "DRAFT",
  "SENT",
  "PARTIALLY_RECEIVED",
  "RECEIVED",
  "CANCELLED",
] as const;
export type PurchaseOrderStatus = (typeof PO_STATUSES)[number];

export const PRODUCTION_STATUSES = [
  "REQUESTED",
  "IN_PRODUCTION",
  "READY",
  "COMPLETED",
  "CANCELLED",
] as const;
export type ProductionStatus = (typeof PRODUCTION_STATUSES)[number];

/** Allowed production status moves. COMPLETED/CANCELLED are terminal. */
export const PRODUCTION_TRANSITIONS: Record<
  ProductionStatus,
  readonly ProductionStatus[]
> = {
  REQUESTED: ["IN_PRODUCTION", "CANCELLED"],
  IN_PRODUCTION: ["READY", "CANCELLED"],
  READY: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
};

export const PARTY_STATUSES = ["ACTIVE", "INACTIVE"] as const;

/** Order in which sources are tried for each fulfilment policy. */
export const SOURCE_ORDER: Record<FulfillmentPolicy, readonly InventorySourceType[]> = {
  OWN_ONLY: ["OWN"],
  SUPPLIER_ONLY: ["SUPPLIER"],
  MADE_TO_ORDER_ONLY: ["MADE_TO_ORDER"],
  OWN_FIRST: ["OWN", "SUPPLIER"],
  SUPPLIER_FIRST: ["SUPPLIER", "OWN"],
  OWN_THEN_SUPPLIER: ["OWN", "SUPPLIER", "MADE_TO_ORDER"],
  CUSTOM_PRIORITY: ["OWN", "SUPPLIER", "MADE_TO_ORDER"],
};

/** A cart/checkout hold lasts this long unless confirmed. */
export const DEFAULT_RESERVATION_MINUTES = 15;
/** Customer-facing "low stock" threshold (units available). */
export const LOW_STOCK_UNITS = 3;
