"use client";

import { Lock, RotateCcw, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CartLines } from "@/components/cart/cart-lines";
import { Button, ButtonLink } from "@/components/ui/button";
import { rupees, track } from "@/lib/analytics/analytics";
import { ApiClientError, apiFetch } from "@/lib/api/client";
import { formatINR } from "@/lib/money";
import { cn } from "@/lib/utils";
import { PRICING } from "@/modules/pricing/constants";
import { useCartStore } from "@/stores/cart-store";
import { AddressForm, type AddressView } from "./address-form";
import { openRazorpay, type PaymentIntent } from "./razorpay";

type Method = "ONLINE" | "COD";
type Options = { online: boolean; cod: boolean };
type Quote = {
  mrpTotal: number;
  subtotal: number;
  couponDiscount: number;
  couponCode?: string;
  shipping: number;
  codFee: number;
  total: number;
  issues: string[];
};

async function fetchHold(m: Method) {
  const [hold, q] = await Promise.all([
    apiFetch<{ expiresAt: string }>("/api/v1/checkout/reserve", {
      method: "POST",
      json: { paymentMethod: m },
    }),
    apiFetch<Quote>("/api/v1/checkout/quote", {
      method: "POST",
      json: { paymentMethod: m },
    }),
  ]);
  return { hold, q };
}

export function CheckoutFlow() {
  const router = useRouter();
  const { cart, refresh } = useCartStore();
  const [addresses, setAddresses] = useState<AddressView[] | null>(null);
  const [addressId, setAddressId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [options, setOptions] = useState<Options | null>(null);
  const [method, setMethod] = useState<Method>("ONLINE");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [expiresAt, setExpiresAt] = useState<Date | null>(null);
  const [left, setLeft] = useState(0);
  const [holdError, setHoldError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // One key per attempt: a double-click or a retry after a dropped connection returns the same order.
  const idemKey = useRef<string>(crypto.randomUUID());

  useEffect(() => {
    let live = true;
    (async () => {
      await refresh();
      track("begin_checkout", {
        currency: "INR",
        value: rupees(useCartStore.getState().cart?.total ?? 0),
      });
      const [addrs, opts] = await Promise.all([
        apiFetch<AddressView[]>("/api/v1/addresses"),
        apiFetch<Options>("/api/v1/checkout/options"),
      ]);
      if (!live) return;
      setAddresses(addrs);
      setAddressId(addrs.find((a) => a.isDefault)?.id ?? addrs[0]?.id ?? null);
      setAdding(addrs.length === 0);
      setOptions(opts);
      setMethod(opts.online ? "ONLINE" : opts.cod ? "COD" : "ONLINE");
    })().catch(
      (e) =>
        live && setHoldError(e instanceof Error ? e.message : "Could not load checkout"),
    );
    return () => {
      live = false;
    };
  }, [refresh]);

  // Hold the stock and price the bag for the chosen payment method.
  const [holdTick, setHoldTick] = useState(0);
  useEffect(() => {
    if (!options) return;
    let live = true;
    fetchHold(method)
      .then(({ hold, q }) => {
        if (!live) return;
        setExpiresAt(new Date(hold.expiresAt));
        setQuote(q);
        setHoldError(null);
      })
      .catch(
        (e) =>
          live &&
          setHoldError(e instanceof Error ? e.message : "Could not hold your items"),
      );
    return () => {
      live = false;
    };
  }, [options, method, holdTick]);

  useEffect(() => {
    if (!expiresAt) return;
    const tick = () =>
      setLeft(Math.max(0, Math.round((expiresAt.getTime() - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [expiresAt]);

  async function place() {
    if (!addressId) {
      setError("Choose or add a delivery address");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const r = await apiFetch<{
        order: { orderNumber: string; pricing: { total: number } };
        payment: PaymentIntent | null;
      }>("/api/v1/orders", {
        method: "POST",
        json: { addressId, paymentMethod: method, idempotencyKey: idemKey.current },
      });
      const n = r.order.orderNumber;
      const sale = {
        currency: "INR" as const,
        transaction_id: n,
        value: rupees(r.order.pricing.total),
      };
      if (method === "COD" || !r.payment) {
        track("purchase", sale);
        router.push(`/account/orders/${n}?placed=1`);
        return;
      }
      const result = await openRazorpay(r.payment, {});
      if (!result) {
        // Closed without paying: the order stays open for the payment window.
        await apiFetch(`/api/v1/orders/${n}/pay`, {
          method: "DELETE",
          json: { reason: "Closed the payment window" },
        }).catch(() => undefined);
        router.push(`/account/orders/${n}?unpaid=1`);
        return;
      }
      await apiFetch(`/api/v1/orders/${n}/pay`, {
        method: "POST",
        json: {
          providerOrderId: result.razorpay_order_id,
          providerPaymentId: result.razorpay_payment_id,
          signature: result.razorpay_signature,
        },
      });
      await refresh();
      track("purchase", sale);
      router.push(`/account/orders/${n}?placed=1`);
    } catch (e) {
      // A refusal from the server (stock changed, bag edited…) means this attempt is over: start a fresh one.
      if (e instanceof ApiClientError) {
        idemKey.current = crypto.randomUUID();
        if (e.status === 409 && e.message.includes("waiting for payment")) {
          const n = (e.details as { orderNumber?: string } | undefined)?.orderNumber;
          if (n) {
            router.push(`/account/orders/${n}`);
            return;
          }
        }
      }
      setError(
        e instanceof Error ? e.message : "Something went wrong. Please try again.",
      );
      setHoldTick((n) => n + 1);
    } finally {
      setBusy(false);
    }
  }

  if (holdError && !quote) {
    return (
      <div role="alert" className="py-12 text-center">
        <p className="text-danger">{holdError}</p>
        <ButtonLink href="/cart" className="mt-6">
          Back to your bag
        </ButtonLink>
      </div>
    );
  }
  if (!cart || !addresses || !options) return null;

  const nothingAvailable = !options.online && !options.cod;

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_24rem]">
      <div className="space-y-10">
        {expiresAt ? (
          <p role="status" className="bg-wine-50 rounded-md px-4 py-3 text-sm">
            We are holding your items for {Math.floor(left / 60)}:
            {String(left % 60).padStart(2, "0")}.
          </p>
        ) : null}

        <section aria-labelledby="co-address">
          <h2 id="co-address" className="font-heading mb-4 text-xl">
            1. Delivery address
          </h2>
          <ul className="space-y-3">
            {addresses.map((a) => (
              <li key={a.id}>
                <label
                  className={cn(
                    "flex cursor-pointer gap-3 rounded-lg border p-4 transition-colors",
                    addressId === a.id
                      ? "border-wine bg-wine-50"
                      : "border-line bg-surface hover:border-wine/50",
                  )}
                >
                  <input
                    type="radio"
                    name="address"
                    className="accent-wine mt-1"
                    checked={addressId === a.id}
                    onChange={() => setAddressId(a.id)}
                  />
                  <span className="text-sm leading-relaxed">
                    <strong>{a.name}</strong> · {a.phone}
                    <br />
                    {a.line1}
                    {a.line2 ? `, ${a.line2}` : ""}
                    {a.landmark ? `, near ${a.landmark}` : ""}
                    <br />
                    {a.city}, {a.state} {a.pincode}
                  </span>
                </label>
              </li>
            ))}
          </ul>
          {adding ? (
            <div className="border-line bg-surface mt-4 rounded-lg border p-5">
              <AddressForm
                onSaved={(a) => {
                  setAddresses((p) => [a, ...(p ?? [])]);
                  setAddressId(a.id);
                  setAdding(false);
                }}
                onCancel={addresses.length > 0 ? () => setAdding(false) : undefined}
              />
            </div>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={() => setAdding(true)}
            >
              Add a new address
            </Button>
          )}
        </section>

        <section aria-labelledby="co-pay">
          <h2 id="co-pay" className="font-heading mb-4 text-xl">
            2. Payment
          </h2>
          {nothingAvailable ? (
            <p role="alert" className="text-danger text-sm">
              Payment is not available right now. Please try again shortly.
            </p>
          ) : (
            <div className="space-y-3">
              {options.online ? (
                <PayOption
                  checked={method === "ONLINE"}
                  onSelect={() => setMethod("ONLINE")}
                  title="Pay online"
                  hint="UPI, cards, netbanking and wallets, on Razorpay's secure page"
                />
              ) : null}
              {options.cod ? (
                <PayOption
                  checked={method === "COD"}
                  onSelect={() => setMethod("COD")}
                  title="Cash on delivery"
                  hint={`${formatINR(PRICING.codFee)} fee, up to ${formatINR(PRICING.codMaxOrderValue)}. We confirm with a code sent to your mobile.`}
                />
              ) : null}
            </div>
          )}
        </section>

        <section aria-labelledby="co-items">
          <h2 id="co-items" className="font-heading mb-4 text-xl">
            3. Your items
          </h2>
          <CartLines compact />
        </section>
      </div>

      <aside className="bg-surface border-line h-fit rounded-lg border p-6 lg:sticky lg:top-24">
        <h2 className="font-heading mb-4 text-xl">Order summary</h2>
        {quote ? (
          <dl className="space-y-2 text-sm">
            <Row label="Subtotal" value={formatINR(quote.mrpTotal)} />
            {quote.mrpTotal > quote.subtotal ? (
              <Row
                label="Discount"
                value={`− ${formatINR(quote.mrpTotal - quote.subtotal)}`}
              />
            ) : null}
            {quote.couponDiscount > 0 ? (
              <Row
                label={`Coupon ${quote.couponCode ?? ""}`}
                value={`− ${formatINR(quote.couponDiscount)}`}
              />
            ) : null}
            <Row
              label="Shipping"
              value={quote.shipping === 0 ? "Free" : formatINR(quote.shipping)}
            />
            {quote.codFee > 0 ? (
              <Row label="Cash on delivery fee" value={formatINR(quote.codFee)} />
            ) : null}
            <div className="border-line flex justify-between border-t pt-3 text-base font-semibold">
              <dt>Total</dt>
              <dd>{formatINR(quote.total)}</dd>
            </div>
            <p className="text-ink-muted text-xs">Prices include GST.</p>
          </dl>
        ) : (
          <p className="text-ink-muted text-sm">Calculating…</p>
        )}
        {quote?.issues.length ? (
          <ul role="alert" className="text-danger mt-4 list-disc pl-5 text-sm">
            {quote.issues.map((i) => (
              <li key={i}>{i}</li>
            ))}
          </ul>
        ) : null}
        {error ? (
          <p role="alert" className="text-danger mt-4 text-sm">
            {error}
          </p>
        ) : null}
        <Button
          type="button"
          size="lg"
          className="mt-6 w-full"
          disabled={
            busy || nothingAvailable || !quote || quote.issues.length > 0 || !addressId
          }
          onClick={place}
        >
          {busy
            ? "Placing your order…"
            : method === "COD"
              ? "Place order"
              : `Pay ${quote ? formatINR(quote.total) : ""}`}
        </Button>
        <p className="text-ink-muted mt-3 text-center text-xs">
          By placing your order you agree to our{" "}
          <Link href="/pages/terms" className="text-wine underline">
            terms
          </Link>{" "}
          and{" "}
          <Link href="/pages/returns" className="text-wine underline">
            return policy
          </Link>
          .
        </p>
        <ul className="border-line mt-4 flex flex-col gap-2 border-t pt-4 text-xs">
          <li className="text-ink-muted flex items-center gap-2">
            <Lock className="size-3.5 shrink-0" aria-hidden /> 256-bit encrypted checkout
          </li>
          <li className="text-ink-muted flex items-center gap-2">
            <ShieldCheck className="size-3.5 shrink-0" aria-hidden /> Payments secured by Razorpay
          </li>
          <li className="text-ink-muted flex items-center gap-2">
            <RotateCcw className="size-3.5 shrink-0" aria-hidden /> 7-day returns on ready-to-ship
            pieces
          </li>
        </ul>
      </aside>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <dt className="text-ink-muted">{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function PayOption({
  checked,
  onSelect,
  title,
  hint,
}: {
  checked: boolean;
  onSelect: () => void;
  title: string;
  hint: string;
}) {
  return (
    <label
      className={cn(
        "flex cursor-pointer gap-3 rounded-lg border p-4 transition-colors",
        checked
          ? "border-wine bg-wine-50"
          : "border-line bg-surface hover:border-wine/50",
      )}
    >
      <input
        type="radio"
        name="method"
        className="accent-wine mt-1"
        checked={checked}
        onChange={onSelect}
      />
      <span className="text-sm">
        <strong className="block">{title}</strong>
        <span className="text-ink-muted">{hint}</span>
      </span>
    </label>
  );
}
