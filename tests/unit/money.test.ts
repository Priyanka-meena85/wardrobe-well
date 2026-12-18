import { describe, expect, it } from "vitest";
import { discountPercent, formatINR, rupeesToPaise } from "@/lib/money";

describe("money", () => {
  it("formats whole rupees without decimals using Indian grouping", () => {
    expect(formatINR(399900).replace(/\s/g, " ")).toBe("₹3,999");
    expect(formatINR(1599900)).toBe("₹15,999");
  });
  it("keeps paise when present", () => {
    expect(formatINR(399950)).toBe("₹3,999.50");
  });
  it("rejects non-integer paise", () => {
    expect(() => formatINR(10.5)).toThrow(TypeError);
  });
  it("converts rupees to integer paise without float drift", () => {
    expect(rupeesToPaise(19.99)).toBe(1999);
    expect(rupeesToPaise(0.1 + 0.2)).toBe(30);
  });
  it("computes discount percent only when discounted", () => {
    expect(discountPercent(599900, 399900)).toBe(33);
    expect(discountPercent(1000, 1000)).toBe(0);
    expect(discountPercent(0, 0)).toBe(0);
  });
});
