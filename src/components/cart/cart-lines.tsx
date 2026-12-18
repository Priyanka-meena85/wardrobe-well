"use client";

import { Minus, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { CloudImage } from "@/components/ui/cloud-image";
import { localProductFallback } from "@/lib/media/cloudinary-url";
import { formatINR } from "@/lib/money";
import { useCartStore } from "@/stores/cart-store";

export function CartLines({ compact = false }: { compact?: boolean }) {
  const { cart, busy, setQuantity, remove, setDrawer } = useCartStore();
  if (!cart) return null;
  return (
    <ul className="divide-line divide-y">
      {cart.lines.map((l) => (
        <li key={l.id} className="flex gap-4 py-4">
          <Link
            href={l.productSlug ? `/products/${l.productSlug}` : "#"}
            onClick={() => setDrawer(false)}
            className="bg-ivory-dark relative block aspect-[3/4] w-20 shrink-0 overflow-hidden rounded-md sm:w-24"
          >
            {(() => {
              const imgSrc =
                l.imagePublicId ??
                (l.productSlug ? localProductFallback(l.productSlug) : undefined);
              return imgSrc ? (
                <CloudImage
                  src={imgSrc}
                  alt={l.name}
                  fill
                  sizes="96px"
                  className="object-cover"
                />
              ) : null;
            })()}
          </Link>
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate font-medium">{l.name}</p>
                {l.sku ? (
                  <p className="text-ink-muted text-sm">
                    {l.color} · {l.size}
                  </p>
                ) : null}
              </div>
              <p
                className={l.unavailable ? "text-ink-muted line-through" : "font-medium"}
              >
                {formatINR(l.unavailable ? l.unitPrice * l.quantity : l.lineTotal)}
              </p>
            </div>
            {l.notice ? (
              <p
                role="status"
                className={l.unavailable ? "text-danger text-sm" : "text-wine text-sm"}
              >
                {l.notice}
              </p>
            ) : null}
            {l.madeToOrderDays ? (
              <p className="text-ink-muted text-sm">
                Made to order · about {l.madeToOrderDays} days
              </p>
            ) : null}
            {l.customisation ? (
              <p className="text-wine text-xs">
                Custom measurements:{" "}
                {Object.entries(l.customisation)
                  .filter(([, v]) => v)
                  .map(([k, v]) => `${k}: ${v}`)
                  .join(" · ")}
              </p>
            ) : null}
            <div className="mt-auto flex items-center justify-between pt-2">
              <div
                className="border-line flex items-center rounded-md border"
                role="group"
                aria-label={`Quantity for ${l.name}`}
              >
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  disabled={busy || l.quantity <= 1}
                  onClick={() => setQuantity(l.id, l.quantity - 1)}
                  className="grid size-9 place-items-center disabled:opacity-40"
                >
                  <Minus className="size-4" />
                </button>
                <span className="w-8 text-center text-sm" aria-live="polite">
                  {l.quantity}
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  disabled={busy || l.quantity >= 10}
                  onClick={() => setQuantity(l.id, l.quantity + 1)}
                  className="grid size-9 place-items-center disabled:opacity-40"
                >
                  <Plus className="size-4" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => remove(l.id)}
                disabled={busy}
                className="text-ink-muted hover:text-danger inline-flex items-center gap-1 text-sm"
              >
                <Trash2 className="size-4" />
                {compact ? <span className="sr-only">Remove {l.name}</span> : "Remove"}
              </button>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
