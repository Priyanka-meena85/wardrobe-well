import { PRICING, type CouponType, type PaymentMethod } from "./constants";

/**
 * Pure pricing. No database, no clock, no floats: every amount is integer paise.
 * Listed prices are GST-inclusive; tax is reported, not added.
 */
export type PricingLine = {
  variantId: string;
  quantity: number;
  mrp: number;
  selling: number;
  taxRateBps: number;
};

export type CouponRule = {
  code: string;
  type: CouponType;
  /** PERCENT: basis points (1000 = 10%). FIXED: paise. */
  value: number;
  minSubtotal?: number;
  /** Cap on a percentage discount, paise. */
  maxDiscount?: number;
};

export type PricedLine = {
  variantId: string;
  quantity: number;
  unitPrice: number;
  lineSubtotal: number;
  discount: number;
  net: number;
  taxIncluded: number;
};

export type PricingResult = {
  lines: PricedLine[];
  mrpTotal: number;
  subtotal: number;
  productSavings: number;
  couponDiscount: number;
  shipping: number;
  codFee: number;
  total: number;
  taxIncluded: number;
  freeShippingRemaining: number;
};

/** Why a coupon cannot be used, or the discount it gives. Never both. */
export function evaluateCoupon(
  rule: CouponRule,
  subtotal: number,
): { ok: true; discount: number } | { ok: false; reason: string } {
  if (rule.minSubtotal && subtotal < rule.minSubtotal) {
    return {
      ok: false,
      reason: `Add items worth ${rule.minSubtotal / 100} or more to use ${rule.code}`,
    };
  }
  let discount =
    rule.type === "PERCENT" ? Math.floor((subtotal * rule.value) / 10_000) : rule.value;
  if (rule.type === "PERCENT" && rule.maxDiscount !== undefined) {
    discount = Math.min(discount, rule.maxDiscount);
  }
  discount = Math.min(discount, subtotal); // never more than the goods
  if (discount <= 0)
    return { ok: false, reason: "This coupon gives no discount on your bag" };
  return { ok: true, discount };
}

/** Split `amount` across weights with no paise lost (largest remainder). */
export function allocate(amount: number, weights: number[]): number[] {
  const total = weights.reduce((a, b) => a + b, 0);
  if (amount <= 0 || total <= 0) return weights.map(() => 0);
  const raw = weights.map((w) => (amount * w) / total);
  const base = raw.map(Math.floor);
  let left = amount - base.reduce((a, b) => a + b, 0);
  const order = raw
    .map((r, i) => ({ i, frac: r - Math.floor(r) }))
    .sort((a, b) => b.frac - a.frac || a.i - b.i);
  for (const { i } of order) {
    if (left <= 0) break;
    base[i]! += 1;
    left -= 1;
  }
  return base;
}

export function computePricing(input: {
  lines: PricingLine[];
  coupon?: CouponRule | null;
  paymentMethod?: PaymentMethod;
}): PricingResult {
  const subtotals = input.lines.map((l) => l.selling * l.quantity);
  const subtotal = subtotals.reduce((a, b) => a + b, 0);
  const mrpTotal = input.lines.reduce((a, l) => a + l.mrp * l.quantity, 0);

  let couponDiscount = 0;
  if (input.coupon) {
    const r = evaluateCoupon(input.coupon, subtotal);
    if (r.ok) couponDiscount = r.discount;
  }
  const perLine = allocate(couponDiscount, subtotals);

  const lines: PricedLine[] = input.lines.map((l, i) => {
    const lineSubtotal = subtotals[i]!;
    const discount = perLine[i]!;
    const net = lineSubtotal - discount;
    return {
      variantId: l.variantId,
      quantity: l.quantity,
      unitPrice: l.selling,
      lineSubtotal,
      discount,
      net,
      taxIncluded: Math.round((net * l.taxRateBps) / (10_000 + l.taxRateBps)),
    };
  });

  const afterDiscount = subtotal - couponDiscount;
  const shipping =
    input.lines.length === 0 || afterDiscount >= PRICING.freeShippingThreshold
      ? 0
      : PRICING.flatShipping;
  const codFee =
    input.paymentMethod === "COD" && input.lines.length > 0 ? PRICING.codFee : 0;

  return {
    lines,
    mrpTotal,
    subtotal,
    productSavings: mrpTotal - subtotal,
    couponDiscount,
    shipping,
    codFee,
    total: afterDiscount + shipping + codFee,
    taxIncluded: lines.reduce((a, l) => a + l.taxIncluded, 0),
    freeShippingRemaining:
      input.lines.length === 0
        ? 0
        : Math.max(0, PRICING.freeShippingThreshold - afterDiscount),
  };
}
