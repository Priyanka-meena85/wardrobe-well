import { Badge } from "@/components/ui/badge";

const ORDER: Record<
  string,
  { label: string; tone: "neutral" | "success" | "warning" | "danger" | "gold" | "wine" }
> = {
  PENDING_PAYMENT: { label: "Awaiting payment", tone: "warning" },
  PENDING_VERIFICATION: { label: "Confirm your order", tone: "warning" },
  CONFIRMED: { label: "Confirmed", tone: "gold" },
  PROCESSING: { label: "Being prepared", tone: "gold" },
  SHIPPED: { label: "Shipped", tone: "wine" },
  DELIVERED: { label: "Delivered", tone: "success" },
  CANCELLED: { label: "Cancelled", tone: "danger" },
};
export const orderStatusLabel = (s: string) => ORDER[s]?.label ?? s;
export function OrderStatusBadge({ status }: { status: string }) {
  const m = ORDER[status] ?? { label: status, tone: "neutral" as const };
  return <Badge tone={m.tone}>{m.label}</Badge>;
}

const PAY: Record<string, string> = {
  PENDING: "Payment pending",
  PAID: "Paid",
  FAILED: "Payment failed",
  PARTIALLY_REFUNDED: "Partly refunded",
  REFUNDED: "Refunded",
  COD_DUE: "Pay on delivery",
  COD_COLLECTED: "Paid in cash",
};
export const paymentStatusLabel = (s: string) => PAY[s] ?? s;

export const RETURN_REASON_LABEL: Record<string, string> = {
  WRONG_SIZE: "Wrong size",
  DEFECTIVE: "Damaged or defective",
  NOT_AS_DESCRIBED: "Not as described",
  CHANGED_MIND: "Changed my mind",
  OTHER: "Other",
};

export const fmtDate = (d: string | Date, withTime = false) =>
  new Date(d).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
