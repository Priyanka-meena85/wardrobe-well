/** Store-wide commercial settings. Moves into an admin settings screen in Milestone 7. */
export const PRICING = {
  /** Orders at or above this (after discount) ship free. Paise. */
  freeShippingThreshold: 299_900,
  /** Flat shipping below the threshold. Paise. */
  flatShipping: 9_900,
  /** Extra charge for cash on delivery. Paise. Applied from Milestone 6. */
  codFee: 5_000,
  /** COD is refused above this order value. Paise. */
  codMaxOrderValue: 5_000_000,
  maxLines: 30,
  maxQuantityPerLine: 10,
} as const;

export const COUPON_TYPES = ["PERCENT", "FIXED"] as const;
export type CouponType = (typeof COUPON_TYPES)[number];
export const COUPON_STATUSES = ["ACTIVE", "DISABLED"] as const;

export type PaymentMethod = "ONLINE" | "COD";
