"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { openRazorpay, type PaymentIntent } from "@/components/checkout/razorpay";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { apiFetch } from "@/lib/api/client";
import { toast } from "@/stores/toast-store";
import { RETURN_REASON_LABEL } from "./status";

function useAction() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function run(fn: () => Promise<string | void>) {
    setBusy(true);
    setError(null);
    try {
      const msg = await fn();
      if (msg) toast.success(msg);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, run };
}

const Err = ({ error }: { error: string | null }) =>
  error ? (
    <p role="alert" className="text-danger mt-2 text-sm">
      {error}
    </p>
  ) : null;

/** Re-open payment for an online order that is still inside its payment window. */
export function PayNowButton({ orderNumber }: { orderNumber: string }) {
  const { busy, error, run } = useAction();
  return (
    <div>
      <Button
        disabled={busy}
        onClick={() =>
          run(async () => {
            const intent = await apiFetch<PaymentIntent | null>(
              `/api/v1/orders/${orderNumber}/pay`,
            );
            if (!intent)
              throw new Error("This order can no longer be paid. Please place it again.");
            const r = await openRazorpay(intent, {});
            if (!r) return;
            await apiFetch(`/api/v1/orders/${orderNumber}/pay`, {
              method: "POST",
              json: {
                providerOrderId: r.razorpay_order_id,
                providerPaymentId: r.razorpay_payment_id,
                signature: r.razorpay_signature,
              },
            });
            return "Payment received";
          })
        }
      >
        {busy ? "Opening payment…" : "Pay now"}
      </Button>
      <Err error={error} />
    </div>
  );
}

/** COD: the customer types the 6-digit code we sent to their mobile. */
export function CodVerify({ orderNumber }: { orderNumber: string }) {
  const { busy, error, run } = useAction();
  const [code, setCode] = useState("");
  return (
    <div className="bg-wine-50 rounded-lg p-5">
      <h3 className="font-heading text-lg">Confirm your order</h3>
      <p className="text-ink-muted mt-1 text-sm">
        We sent a 6-digit code to your mobile. Enter it to confirm this cash on delivery
        order.
      </p>
      <form
        className="mt-4 flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          void run(async () => {
            await apiFetch(`/api/v1/orders/${orderNumber}/cod`, {
              method: "POST",
              json: { code },
            });
            return "Order confirmed";
          });
        }}
      >
        <div className="w-44">
          <Field id="cod-code" label="Code">
            <Input
              id="cod-code"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="000000"
            />
          </Field>
        </div>
        <Button type="submit" disabled={busy || code.length !== 6}>
          Confirm order
        </Button>
        <Button
          type="button"
          variant="ghost"
          disabled={busy}
          onClick={() =>
            run(async () => {
              await apiFetch(`/api/v1/orders/${orderNumber}/cod`, { method: "PUT" });
              return "A new code is on its way";
            })
          }
        >
          Send a new code
        </Button>
      </form>
      <Err error={error} />
    </div>
  );
}

export function CancelOrderButton({ orderNumber }: { orderNumber: string }) {
  const { busy, error, run } = useAction();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  if (!open) {
    return (
      <Button variant="outline" onClick={() => setOpen(true)}>
        Cancel order
      </Button>
    );
  }
  return (
    <div className="border-line bg-surface max-w-md rounded-lg border p-4">
      <Field id="cancel-reason" label="Why are you cancelling?">
        <Input
          id="cancel-reason"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          maxLength={300}
        />
      </Field>
      <div className="mt-3 flex gap-3">
        <Button
          disabled={busy || reason.trim().length < 3}
          onClick={() =>
            run(async () => {
              await apiFetch(`/api/v1/orders/${orderNumber}/cancel`, {
                method: "POST",
                json: { reason },
              });
              return "Order cancelled. Any payment will be refunded.";
            })
          }
        >
          Confirm cancellation
        </Button>
        <Button variant="ghost" onClick={() => setOpen(false)}>
          Keep order
        </Button>
      </div>
      <Err error={error} />
    </div>
  );
}

type ReturnableItem = {
  id: string;
  name: string;
  size: string;
  color: string;
  max: number;
};

export function ReturnForm({
  orderNumber,
  items,
}: {
  orderNumber: string;
  items: ReturnableItem[];
}) {
  const { busy, error, run } = useAction();
  const [open, setOpen] = useState(false);
  const [requestType, setRequestType] = useState<"RETURN" | "EXCHANGE">("RETURN");
  const [exchangeSize, setExchangeSize] = useState("");
  const [qty, setQty] = useState<Record<string, number>>({});
  const [reason, setReason] = useState("WRONG_SIZE");
  const [comment, setComment] = useState("");
  const chosen = items.filter((i) => (qty[i.id] ?? 0) > 0);

  if (items.length === 0) return null;
  if (!open) {
    return (
      <Button variant="outline" onClick={() => setOpen(true)}>
        Return or exchange items
      </Button>
    );
  }
  return (
    <div className="border-line bg-surface max-w-xl space-y-4 rounded-lg border p-5">
      <h3 className="font-heading text-lg">Return or exchange items</h3>
      <div className="flex gap-3 text-sm">
        {(["RETURN", "EXCHANGE"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setRequestType(t)}
            className={`rounded-md border px-3 py-1.5 ${
              requestType === t
                ? "border-wine bg-wine text-ivory"
                : "border-line hover:border-wine"
            }`}
          >
            {t === "RETURN" ? "Return for refund" : "Exchange size / piece"}
          </button>
        ))}
      </div>
      {requestType === "EXCHANGE" ? (
        <Field id="ex-size" label="Requested size for exchange">
          <Input
            id="ex-size"
            value={exchangeSize}
            onChange={(e) => setExchangeSize(e.target.value)}
            placeholder="e.g. M, L, XL"
            maxLength={30}
          />
        </Field>
      ) : null}
      <ul className="space-y-3">
        {items.map((i) => (
          <li key={i.id} className="flex items-center justify-between gap-4 text-sm">
            <span>
              {i.name}{" "}
              <span className="text-ink-muted">
                · {i.size} · {i.color}
              </span>
            </span>
            <select
              aria-label={`Quantity to return for ${i.name}`}
              className="border-line bg-surface h-10 rounded-md border px-2"
              value={qty[i.id] ?? 0}
              onChange={(e) => setQty((p) => ({ ...p, [i.id]: Number(e.target.value) }))}
            >
              {Array.from({ length: i.max + 1 }, (_, n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </li>
        ))}
      </ul>
      <Field id="ret-reason" label="Reason">
        <select
          id="ret-reason"
          className="border-line bg-surface h-11 w-full rounded-md border px-3 text-sm"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        >
          {Object.entries(RETURN_REASON_LABEL).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </Field>
      <Field id="ret-comment" label="Anything we should know? (optional)">
        <Input
          id="ret-comment"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          maxLength={500}
        />
      </Field>
      <div className="flex gap-3">
        <Button
          disabled={busy || chosen.length === 0}
          onClick={() =>
            run(async () => {
              await apiFetch(`/api/v1/orders/${orderNumber}/returns`, {
                method: "POST",
                json: {
                  requestType,
                  ...(requestType === "EXCHANGE" && exchangeSize.trim()
                    ? { exchangeSize: exchangeSize.trim() }
                    : {}),
                  items: chosen.map((i) => ({
                    itemId: i.id,
                    quantity: qty[i.id],
                    reason,
                    comment: comment || undefined,
                  })),
                },
              });
              setOpen(false);
              return requestType === "EXCHANGE"
                ? "Exchange requested. We will email you once it is reviewed."
                : "Return requested. We will email you once it is reviewed.";
            })
          }
        >
          {requestType === "EXCHANGE" ? "Request exchange" : "Request return"}
        </Button>
        <Button variant="ghost" onClick={() => setOpen(false)}>
          Close
        </Button>
      </div>
      <Err error={error} />
    </div>
  );
}
