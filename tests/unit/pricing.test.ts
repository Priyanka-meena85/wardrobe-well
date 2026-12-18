import { describe, expect, it } from "vitest";
import {
  allocate,
  computePricing,
  evaluateCoupon,
  type PricingLine,
} from "@/modules/pricing/pricing";

const line = (
  id: string,
  qty: number,
  selling: number,
  mrp = selling,
  tax = 500,
): PricingLine => ({
  variantId: id,
  quantity: qty,
  selling,
  mrp,
  taxRateBps: tax,
});

describe("allocate", () => {
  it("never loses or invents a paisa", () => {
    for (const [amt, w] of [
      [100, [1, 1, 1]],
      [7, [3, 3, 3]],
      [1, [5, 5]],
      [999, [1, 2, 3, 4]],
    ] as const) {
      const out = allocate(amt, [...w]);
      expect(out.reduce((a, b) => a + b, 0)).toBe(amt);
      expect(out.every((n) => Number.isInteger(n) && n >= 0)).toBe(true);
    }
  });
  it("returns zeros for no discount or no weight", () => {
    expect(allocate(0, [1, 2])).toEqual([0, 0]);
    expect(allocate(5, [0, 0])).toEqual([0, 0]);
  });
});

describe("evaluateCoupon", () => {
  const pct = { code: "FEST10", type: "PERCENT" as const, value: 1000 };
  it("computes percentage with floor rounding", () => {
    expect(evaluateCoupon(pct, 99_999)).toEqual({ ok: true, discount: 9_999 });
  });
  it("honours the cap and minimum", () => {
    expect(evaluateCoupon({ ...pct, maxDiscount: 5_000 }, 100_000)).toEqual({
      ok: true,
      discount: 5_000,
    });
    expect(evaluateCoupon({ ...pct, minSubtotal: 200_000 }, 100_000).ok).toBe(false);
  });
  it("never discounts more than the goods", () => {
    expect(
      evaluateCoupon({ code: "BIG", type: "FIXED", value: 500_000 }, 120_000),
    ).toEqual({ ok: true, discount: 120_000 });
  });
  it("rejects a zero discount", () => {
    expect(evaluateCoupon({ ...pct, value: 1 }, 100).ok).toBe(false);
  });
});

describe("computePricing", () => {
  it("totals a plain bag with flat shipping below the threshold", () => {
    const r = computePricing({ lines: [line("a", 2, 100_000, 150_000)] });
    expect(r).toMatchObject({
      subtotal: 200_000,
      mrpTotal: 300_000,
      productSavings: 100_000,
      shipping: 9_900,
      total: 209_900,
    });
    expect(r.freeShippingRemaining).toBe(99_900);
  });
  it("ships free at the threshold", () => {
    const r = computePricing({ lines: [line("a", 1, 299_900)] });
    expect(r.shipping).toBe(0);
    expect(r.total).toBe(299_900);
  });
  it("judges free shipping after the coupon", () => {
    const r = computePricing({
      lines: [line("a", 1, 310_000)],
      coupon: { code: "X", type: "FIXED", value: 20_000 },
    });
    expect(r.couponDiscount).toBe(20_000);
    expect(r.shipping).toBe(9_900);
    expect(r.total).toBe(310_000 - 20_000 + 9_900);
  });
  it("splits the coupon across lines exactly and reports tax on the net amount", () => {
    const r = computePricing({
      lines: [line("a", 1, 100_001), line("b", 2, 50_000, 50_000, 1200)],
      coupon: { code: "X", type: "FIXED", value: 10_001 },
    });
    expect(r.lines.reduce((n, l) => n + l.discount, 0)).toBe(10_001);
    expect(r.lines.reduce((n, l) => n + l.net, 0)).toBe(r.subtotal - 10_001);
    const b = r.lines[1]!;
    expect(b.taxIncluded).toBe(Math.round((b.net * 1200) / 11_200));
  });
  it("adds the COD fee only for COD", () => {
    const base = { lines: [line("a", 1, 400_000)] };
    expect(computePricing({ ...base, paymentMethod: "ONLINE" }).codFee).toBe(0);
    expect(computePricing({ ...base, paymentMethod: "COD" }).total).toBe(405_000);
  });
  it("an empty bag costs nothing", () => {
    expect(computePricing({ lines: [] })).toMatchObject({
      subtotal: 0,
      shipping: 0,
      total: 0,
    });
  });
  it("ignores a coupon that does not qualify rather than failing", () => {
    const r = computePricing({
      lines: [line("a", 1, 50_000)],
      coupon: { code: "X", type: "FIXED", value: 1_000, minSubtotal: 100_000 },
    });
    expect(r.couponDiscount).toBe(0);
  });
});
