"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CartLines } from "@/components/cart/cart-lines";
import { CartSummary } from "@/components/cart/cart-summary";
import { ButtonLink } from "@/components/ui/button";
import { apiFetch } from "@/lib/api/client";
import { useCartStore } from "@/stores/cart-store";

/**
 * Holds the bag's stock for the customer. Address and payment arrive with the commerce
 * engine (Milestone 6); until then this page proves the hold and shows the final total.
 */
export function CheckoutHold() {
  const { cart, refresh } = useCartStore();
  const [expiresAt, setExpiresAt] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [left, setLeft] = useState(0);

  useEffect(() => {
    let live = true;
    (async () => {
      await refresh();
      try {
        const r = await apiFetch<{ expiresAt: string }>("/api/v1/checkout/reserve", {
          method: "POST",
          json: { paymentMethod: "ONLINE" },
        });
        if (live) setExpiresAt(new Date(r.expiresAt));
      } catch (e) {
        if (live) setError(e instanceof Error ? e.message : "Could not hold your items");
      }
    })();
    return () => {
      live = false;
    };
  }, [refresh]);

  useEffect(() => {
    if (!expiresAt) return;
    const tick = () =>
      setLeft(Math.max(0, Math.round((expiresAt.getTime() - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [expiresAt]);

  if (error) {
    return (
      <div role="alert" className="py-12 text-center">
        <p className="text-danger">{error}</p>
        <ButtonLink href="/cart" className="mt-6">
          Back to your bag
        </ButtonLink>
      </div>
    );
  }
  if (!cart) return null;

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_24rem]">
      <div>
        {expiresAt ? (
          <p role="status" className="bg-wine-50 mb-6 rounded-md px-4 py-3 text-sm">
            We are holding your items for {Math.floor(left / 60)}:
            {String(left % 60).padStart(2, "0")}.
          </p>
        ) : (
          <p className="text-ink-muted mb-6 text-sm">Holding your items…</p>
        )}
        <CartLines compact />
        <p className="text-ink-muted mt-6 text-sm">
          Delivery address and payment open with the next release.{" "}
          <Link href="/cart" className="text-wine underline">
            Edit bag
          </Link>
        </p>
      </div>
      <aside className="bg-surface border-line h-fit rounded-lg border p-6">
        <h2 className="font-heading mb-4 text-xl">Order summary</h2>
        <CartSummary showCoupon={false} hideCheckout />
      </aside>
    </div>
  );
}
