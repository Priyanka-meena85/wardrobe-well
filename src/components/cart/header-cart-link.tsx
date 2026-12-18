"use client";

import { ShoppingBag } from "lucide-react";
import { useCartStore } from "@/stores/cart-store";

export function HeaderCartLink({ className }: { className: string }) {
  const count = useCartStore((s) => s.cart?.itemCount ?? 0);
  const setDrawer = useCartStore((s) => s.setDrawer);
  return (
    <button
      type="button"
      aria-label={count > 0 ? `Shopping bag, ${count} items` : "Shopping bag"}
      onClick={() => setDrawer(true)}
      className={`${className} relative`}
    >
      <ShoppingBag className="size-5" />
      {count > 0 ? (
        <span className="bg-wine text-ivory absolute top-1 right-0.5 grid min-w-4 place-items-center rounded-full px-1 text-[10px] leading-4">
          {count}
        </span>
      ) : null}
    </button>
  );
}
