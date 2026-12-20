import type { Paise } from "@/lib/money";

/** 1 reward point per ₹100 (10,000 paise) spent. */
const PAISE_PER_POINT = 10_000;

export function pointsForOrderTotal(totalPaise: Paise): number {
  return Math.max(0, Math.floor(totalPaise / PAISE_PER_POINT));
}
