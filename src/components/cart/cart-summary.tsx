"use client";

import { useState } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { formatINR } from "@/lib/money";
import { PRICING } from "@/modules/pricing/constants";
import { useCartStore } from "@/stores/cart-store";

export function CartSummary({
  showCoupon = true,
  hideCheckout = false,
  onNavigate,
}: {
  showCoupon?: boolean;
  hideCheckout?: boolean;
  onNavigate?: () => void;
}) {
  const { cart, busy, applyCoupon, removeCoupon } = useCartStore();
  const [code, setCode] = useState("");
  if (!cart) return null;
  const progress = Math.min(
    100,
    Math.round(
      ((PRICING.freeShippingThreshold - cart.freeShippingRemaining) /
        PRICING.freeShippingThreshold) *
        100,
    ),
  );

  return (
    <div className="space-y-4">
      {cart.lines.length > 0 ? (
        <div>
          <p className="text-sm">
            {cart.freeShippingRemaining > 0
              ? `Add ${formatINR(cart.freeShippingRemaining)} more for free shipping`
              : "You have free shipping"}
          </p>
          <div
            className="bg-ivory-dark mt-2 h-1.5 overflow-hidden rounded-full"
            role="progressbar"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Progress to free shipping"
          >
            <div
              className="bg-wine h-full transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      ) : null}

      {showCoupon && cart.lines.length > 0 ? (
        cart.couponCode ? (
          <div className="bg-wine-50 flex items-center justify-between rounded-md px-3 py-2 text-sm">
            <span>
              <strong>{cart.couponCode}</strong> applied
            </span>
            <button
              type="button"
              className="text-wine underline"
              onClick={() => removeCoupon()}
              disabled={busy}
            >
              Remove
            </button>
          </div>
        ) : (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (code && (await applyCoupon(code))) setCode("");
            }}
            className="flex gap-2"
          >
            <Input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="Coupon code"
              aria-label="Coupon code"
              maxLength={20}
            />
            <Button type="submit" variant="outline" disabled={busy || !code}>
              Apply
            </Button>
          </form>
        )
      ) : null}
      {cart.couponMessage ? (
        <p role="status" className="text-danger text-sm">
          {cart.couponMessage}
        </p>
      ) : null}

      <dl className="space-y-2 text-sm">
        <Row label="Subtotal" value={formatINR(cart.mrpTotal)} />
        {cart.mrpTotal > cart.subtotal ? (
          <Row
            label="Product discount"
            value={`−${formatINR(cart.mrpTotal - cart.subtotal)}`}
            good
          />
        ) : null}
        {cart.couponDiscount > 0 ? (
          <Row
            label={`Coupon ${cart.couponCode}`}
            value={`−${formatINR(cart.couponDiscount)}`}
            good
          />
        ) : null}
        <Row
          label="Shipping"
          value={
            cart.lines.length === 0
              ? "—"
              : cart.shipping === 0
                ? "Free"
                : formatINR(cart.shipping)
          }
        />
        <div className="border-line flex justify-between border-t pt-3 text-base font-medium">
          <dt>Total</dt>
          <dd>{formatINR(cart.total)}</dd>
        </div>
        {cart.taxIncluded > 0 ? (
          <p className="text-ink-muted text-xs">
            Includes {formatINR(cart.taxIncluded)} GST
          </p>
        ) : null}
      </dl>

      {cart.issues.length > 0 ? (
        <ul role="alert" className="text-danger list-disc pl-5 text-sm">
          {cart.issues.map((i) => (
            <li key={i}>{i}</li>
          ))}
        </ul>
      ) : null}
      {hideCheckout ? null : (
        <ButtonLink
          href="/checkout"
          size="lg"
          className="w-full"
          aria-disabled={cart.lines.length === 0 || cart.issues.length > 0}
          onClick={onNavigate}
        >
          Checkout
        </ButtonLink>
      )}
    </div>
  );
}

function Row({ label, value, good }: { label: string; value: string; good?: boolean }) {
  return (
    <div className="flex justify-between">
      <dt className="text-ink-muted">{label}</dt>
      <dd className={good ? "text-success" : undefined}>{value}</dd>
    </div>
  );
}
