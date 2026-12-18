"use client";

import { useCartStore } from "@/stores/cart-store";
import { ButtonLink } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { CartLines } from "./cart-lines";
import { CartSummary } from "./cart-summary";

export function CartPage() {
  const cart = useCartStore((s) => s.cart);
  if (!cart) return <Skeleton className="h-64 w-full" />;
  if (cart.lines.length === 0) {
    return (
      <div className="py-16 text-center">
        <p className="text-ink-muted">Your bag is empty.</p>
        <ButtonLink href="/shop" className="mt-6">
          Browse the collection
        </ButtonLink>
      </div>
    );
  }
  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_24rem]">
      <CartLines />
      <aside className="bg-surface border-line h-fit rounded-lg border p-6 lg:sticky lg:top-28">
        <h2 className="font-heading mb-4 text-xl">Order summary</h2>
        <CartSummary />
      </aside>
    </div>
  );
}
