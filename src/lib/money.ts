/**
 * Money is stored and calculated as integer paise everywhere on the server.
 * Floats are only produced at the display edge.
 */
export type Paise = number;

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const inrFormatterWithPaise = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatINR(amountInPaise: Paise): string {
  if (!Number.isInteger(amountInPaise)) {
    throw new TypeError("Money amounts must be integer paise");
  }
  return amountInPaise % 100 === 0
    ? inrFormatter.format(amountInPaise / 100)
    : inrFormatterWithPaise.format(amountInPaise / 100);
}

export function rupeesToPaise(rupees: number): Paise {
  return Math.round(rupees * 100);
}

/** Whole-number discount percentage of sale price against MRP; 0 when not discounted. */
export function discountPercent(mrp: Paise, selling: Paise): number {
  if (mrp <= 0 || selling >= mrp) return 0;
  return Math.round(((mrp - selling) / mrp) * 100);
}
