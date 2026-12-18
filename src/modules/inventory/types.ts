export type AvailabilityStatus =
  "IN_STOCK" | "LOW_STOCK" | "MADE_TO_ORDER" | "OUT_OF_STOCK";

export type VariantAvailability = {
  variantId: string;
  status: AvailabilityStatus;
  /** Whether a customer can add at least one unit. */
  purchasable: boolean;
  maxQuantity: number;
  /** Set when the item would be made to order. */
  leadDays?: number;
};
