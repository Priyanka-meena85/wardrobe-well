"use client";

import { motion } from "motion/react";
import { Check, ShoppingBag } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { BackInStock } from "@/components/product/back-in-stock";
import { PriceDisplay } from "@/components/product/price-display";
import { WishlistButton } from "@/components/shop/wishlist-button";
import { rupees, track } from "@/lib/analytics/analytics";
import { cn } from "@/lib/utils";
import type { VariantAvailability } from "@/modules/inventory/types";
import { useCartStore } from "@/stores/cart-store";
import type { VariantDTO } from "@/modules/catalogue/types";

export function ProductPurchase({
  productId,
  name,
  variants,
  madeToOrder,
}: {
  productId: string;
  name: string;
  variants: VariantDTO[];
  madeToOrder: boolean;
}) {
  const colors = useMemo(() => {
    const seen = new Map<string, string | undefined>();
    for (const v of variants) if (!seen.has(v.color)) seen.set(v.color, v.colorHex);
    return [...seen.entries()].map(([color, hex]) => ({ color, hex }));
  }, [variants]);

  const [color, setColor] = useState(colors[0]?.color ?? "");
  const [size, setSize] = useState<string | null>(null);
  const [added, setAdded] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const { add, busy } = useCartStore();
  const [stock, setStock] = useState<Record<string, VariantAvailability>>({});

  // Stock status loads after first paint so the page itself stays cacheable.
  useEffect(() => {
    const ids = variants.map((v) => v.id).join(",");
    const controller = new AbortController();
    fetch(`/api/v1/inventory/availability?variantIds=${ids}`, {
      signal: controller.signal,
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((body: { data?: VariantAvailability[] } | null) => {
        if (body?.data)
          setStock(Object.fromEntries(body.data.map((a) => [a.variantId, a])));
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [variants]);

  const forColor = variants.filter((v) => v.color === color);
  const selected = forColor.find((v) => v.size === size);
  const shown =
    selected ??
    forColor.reduce<VariantDTO | undefined>(
      (a, b) => (!a || b.selling < a.selling ? b : a),
      undefined,
    );

  async function onAdd() {
    setAttempted(true);
    if (!selected || stock[selected.id]?.purchasable === false) return;
    const ok = await add(selected.id, 1);
    if (ok) {
      track("add_to_cart", {
        currency: "INR",
        value: rupees(selected.selling),
        items: [
          {
            item_id: selected.sku,
            item_name: selected.sku,
            price: rupees(selected.selling),
            quantity: 1,
          },
        ],
      });
      setAdded(true);
      setTimeout(() => setAdded(false), 2200);
    }
  }

  return (
    <div className="space-y-6">
      {shown ? (
        <PriceDisplay mrp={shown.mrp} selling={shown.selling} className="text-2xl" />
      ) : null}
      <p className="text-ink-muted text-xs">
        Inclusive of taxes. Shipping calculated at checkout.
      </p>

      {colors.length > 1 || colors[0] ? (
        <fieldset>
          <legend className="mb-2 text-sm font-medium">
            Colour: <span className="text-ink-muted font-normal">{color}</span>
          </legend>
          <div className="flex flex-wrap gap-2">
            {colors.map((c) => (
              <button
                key={c.color}
                type="button"
                aria-pressed={c.color === color}
                aria-label={c.color}
                onClick={() => {
                  setColor(c.color);
                  setSize(null);
                }}
                className={cn(
                  "flex h-11 items-center gap-2 rounded-md border px-3 text-sm",
                  c.color === color
                    ? "border-wine bg-wine-50"
                    : "border-line hover:border-wine",
                )}
              >
                {c.hex ? (
                  <span
                    aria-hidden
                    className="border-line size-5 rounded-full border"
                    style={{ background: c.hex }}
                  />
                ) : null}
                {c.color}
              </button>
            ))}
          </div>
        </fieldset>
      ) : null}

      <fieldset>
        <legend className="mb-2 text-sm font-medium">Size</legend>
        <div className="flex flex-wrap gap-2">
          {forColor.map((v) => {
            const active = v.size === size;
            return (
              <button
                key={v.id}
                type="button"
                aria-pressed={active}
                onClick={() => setSize(v.size)}
                className={cn(
                  "border-line relative flex h-11 min-w-12 items-center justify-center rounded-md border px-3 text-sm",
                  active && "text-wine",
                  stock[v.id]?.purchasable === false && "text-ink-muted/60 line-through",
                )}
              >
                {active ? (
                  <motion.span
                    layoutId="pdp-size-ring"
                    className="border-wine absolute inset-0 rounded-md border-2"
                    transition={{ type: "spring", stiffness: 500, damping: 35 }}
                  />
                ) : null}
                <span className="relative">{v.size}</span>
              </button>
            );
          })}
        </div>
        {attempted && !selected ? (
          <p role="alert" className="text-danger mt-2 text-sm">
            Please choose a size.
          </p>
        ) : null}
      </fieldset>

      {selected && stock[selected.id]?.status === "OUT_OF_STOCK" ? (
        <p role="status" className="text-danger text-sm">
          Currently out of stock in this size.
        </p>
      ) : null}
      {selected && stock[selected.id]?.status === "OUT_OF_STOCK" ? (
        <BackInStock variantId={selected.id} />
      ) : null}
      {selected && stock[selected.id]?.status === "LOW_STOCK" ? (
        <p role="status" className="text-wine text-sm">
          Only a few left in this size.
        </p>
      ) : null}
      {selected && stock[selected.id]?.status === "MADE_TO_ORDER" ? (
        <p role="status" className="bg-gold-light/30 rounded-md px-3 py-2 text-sm">
          Made for you: ready in about {stock[selected.id]?.leadDays} days before
          dispatch.
        </p>
      ) : null}

      {madeToOrder || selected?.fulfillmentPolicy === "MADE_TO_ORDER_ONLY" ? (
        <p className="bg-gold-light/30 rounded-md px-3 py-2 text-sm">
          Made to order
          {selected?.productionLeadDays
            ? `: ready in about ${selected.productionLeadDays} days before dispatch`
            : ": produced after you order"}
          .
        </p>
      ) : null}

      <div className="flex gap-3">
        <Button
          size="lg"
          className="flex-1"
          onClick={onAdd}
          disabled={busy || (!!selected && stock[selected.id]?.purchasable === false)}
          aria-live="polite"
        >
          <motion.span
            key={String(added)}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2"
          >
            {added ? <Check className="size-4" /> : <ShoppingBag className="size-4" />}
            {added ? "Added to bag" : "Add to bag"}
          </motion.span>
        </Button>
        <WishlistButton
          productId={productId}
          label={name}
          className="border-line size-12 border"
        />
      </div>
    </div>
  );
}
