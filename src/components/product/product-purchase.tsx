"use client";

import { motion } from "motion/react";
import { Check, MapPin, MessageCircle, Ruler, ShoppingBag, Zap } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { BackInStock } from "@/components/product/back-in-stock";
import { FitConfidence } from "@/components/product/fit-confidence";
import { PriceDisplay } from "@/components/product/price-display";
import { WishlistButton } from "@/components/shop/wishlist-button";
import { rupees, track } from "@/lib/analytics/analytics";
import { cn } from "@/lib/utils";
import type { VariantAvailability } from "@/modules/inventory/types";
import { useCartStore } from "@/stores/cart-store";
import type { FitSummary, VariantDTO } from "@/modules/catalogue/types";

type CustomMeasurements = {
  bust: string;
  waist: string;
  hips: string;
  length: string;
  shoulder: string;
  note: string;
};

const EMPTY_MEASUREMENTS: CustomMeasurements = {
  bust: "",
  waist: "",
  hips: "",
  length: "",
  shoulder: "",
  note: "",
};

export function ProductPurchase({
  productId,
  slug,
  name,
  variants,
  madeToOrder,
  fitSummary,
}: {
  productId: string;
  slug: string;
  name: string;
  variants: VariantDTO[];
  madeToOrder: boolean;
  fitSummary?: FitSummary;
}) {
  const router = useRouter();
  const colors = useMemo(() => {
    const seen = new Map<string, string | undefined>();
    for (const v of variants) if (!seen.has(v.color)) seen.set(v.color, v.colorHex);
    return [...seen.entries()].map(([color, hex]) => ({ color, hex }));
  }, [variants]);

  const [color, setColor] = useState(colors[0]?.color ?? "");
  const [size, setSize] = useState<string | null>(null);
  const [added, setAdded] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [showMeasure, setShowMeasure] = useState(false);
  const [measurements, setMeasurements] =
    useState<CustomMeasurements>(EMPTY_MEASUREMENTS);
  const [pincode, setPincode] = useState("");
  const [pinMsg, setPinMsg] = useState<string | null>(null);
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

  useEffect(() => {
    const minPrice = variants.reduce(
      (min, v) => Math.min(min, v.selling),
      variants[0]?.selling ?? 0,
    );
    track("view_item", {
      currency: "INR",
      value: rupees(minPrice),
      items: [{ item_id: slug, item_name: name, price: rupees(minPrice) }],
    });
    // Fire once per product page, independent of later size/colour selection.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId]);

  const forColor = variants.filter((v) => v.color === color);
  // A product with only one size (e.g. "FREE") should not force an extra click.
  const effectiveSize = size ?? (forColor.length === 1 ? forColor[0]!.size : null);
  const selected = forColor.find((v) => v.size === effectiveSize);
  const shown =
    selected ??
    forColor.reduce<VariantDTO | undefined>(
      (a, b) => (!a || b.selling < a.selling ? b : a),
      undefined,
    );

  const isMto =
    madeToOrder ||
    selected?.fulfillmentPolicy === "MADE_TO_ORDER_ONLY" ||
    (!!selected && stock[selected.id]?.status === "MADE_TO_ORDER");

  const leadDays =
    (selected && stock[selected.id]?.leadDays) || selected?.productionLeadDays || 10;

  async function addSelected(openDrawer: boolean) {
    setAttempted(true);
    if (!selected || stock[selected.id]?.purchasable === false) return false;
    const hasCustom = Object.values(measurements).some((v) => v.trim().length > 0);
    const ok = await add(
      selected.id,
      1,
      hasCustom ? measurements : undefined,
      openDrawer,
    );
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
    }
    return ok;
  }

  async function onAdd() {
    const ok = await addSelected(true);
    if (ok) {
      setAdded(true);
      setTimeout(() => setAdded(false), 2200);
    }
  }

  async function onBuyNow() {
    const ok = await addSelected(false);
    if (ok) router.push("/checkout");
  }

  function checkPincode(e: React.FormEvent) {
    e.preventDefault();
    const clean = pincode.trim();
    if (!/^[1-9]\d{5}$/.test(clean)) {
      setPinMsg("Enter a valid 6-digit Indian PIN code.");
      return;
    }
    const metro = /^[1456]/.test(clean);
    const transit = metro ? "3–5" : "5–8";
    if (isMto) {
      setPinMsg(
        `Deliverable to ${clean}. Made to order (${leadDays} days stitching + ${transit} days shipping).`,
      );
    } else {
      setPinMsg(
        `Deliverable to ${clean}. Estimated delivery in ${transit} business days. COD & express available.`,
      );
    }
  }

  async function loadSavedMeasurements() {
    try {
      const r = await fetch("/api/v1/account/profile");
      if (!r.ok) return;
      const body = (await r.json()) as {
        data?: { measurements?: Partial<CustomMeasurements> };
      };
      if (body.data?.measurements) {
        setMeasurements((m) => ({
          ...m,
          ...Object.fromEntries(
            Object.entries(body.data!.measurements!).map(([k, v]) => [k, v ?? ""]),
          ),
        }));
      }
    } catch {
      /* ignore when signed out */
    }
  }

  const [origin, setOrigin] = useState("");
  useEffect(() => {
    // Read from window once on mount; it differs between server and client render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOrigin(window.location.origin);
  }, []);
  const shareText = `Look at ${name} from HOUSE OF D'SEEHRA: ${origin}/products/${slug}`;

  return (
    <div className="space-y-6">
      {shown ? (
        <div className="space-y-1">
          <PriceDisplay mrp={shown.mrp} selling={shown.selling} className="text-2xl" />
          <p className="text-ink-muted font-mono text-xs">SKU: {shown.sku}</p>
        </div>
      ) : null}
      <p className="text-ink-muted text-xs">
        Inclusive of taxes. Free shipping across India above ₹2,999.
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
            const active = v.size === effectiveSize;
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

      {fitSummary ? <FitConfidence summary={fitSummary} /> : null}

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

      {isMto ? (
        <div className="border-gold/40 bg-gold-light/20 space-y-3 rounded-lg border p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium">
              Custom stitching available ({leadDays} days lead time)
            </p>
            <button
              type="button"
              onClick={() => setShowMeasure((s) => !s)}
              className="text-wine inline-flex items-center gap-1 text-xs underline"
            >
              <Ruler className="size-3.5" aria-hidden />
              {showMeasure ? "Hide measurement form" : "Add custom measurements"}
            </button>
          </div>
          {showMeasure ? (
            <div className="space-y-3 pt-1">
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={loadSavedMeasurements}
                  className="text-wine text-xs underline"
                >
                  Load saved measurements
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {(["bust", "waist", "hips", "length", "shoulder"] as const).map((k) => (
                  <label key={k} className="block text-xs">
                    <span className="text-ink-muted capitalize">{k} (in)</span>
                    <Input
                      value={measurements[k]}
                      onChange={(e) =>
                        setMeasurements({ ...measurements, [k]: e.target.value })
                      }
                      placeholder="e.g. 34"
                      className="mt-1 h-9 text-xs"
                    />
                  </label>
                ))}
              </div>
              <Input
                value={measurements.note}
                onChange={(e) =>
                  setMeasurements({ ...measurements, note: e.target.value })
                }
                placeholder="Sleeve style, neckline or customisation notes"
                className="h-9 text-xs"
              />
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="flex flex-wrap gap-3">
        <Button
          size="lg"
          className="min-w-40 flex-1"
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
        <Button
          size="lg"
          variant="gold"
          onClick={onBuyNow}
          disabled={busy || (!!selected && stock[selected.id]?.purchasable === false)}
        >
          <Zap className="mr-1.5 size-4" aria-hidden />
          Buy now
        </Button>
        <WishlistButton
          productId={productId}
          label={name}
          className="border-line size-12 border"
        />
      </div>

      <form
        onSubmit={checkPincode}
        className="border-line space-y-2 rounded-lg border p-3.5"
      >
        <label
          htmlFor="pin-check"
          className="flex items-center gap-1.5 text-xs font-medium"
        >
          <MapPin className="text-wine size-3.5" aria-hidden />
          Check delivery &amp; COD availability
        </label>
        <div className="flex gap-2">
          <Input
            id="pin-check"
            inputMode="numeric"
            maxLength={6}
            value={pincode}
            onChange={(e) => setPincode(e.target.value.replace(/\D/g, ""))}
            placeholder="Enter 6-digit PIN code"
            className="h-9 text-sm"
          />
          <Button type="submit" variant="outline" size="sm">
            Check
          </Button>
        </div>
        {pinMsg ? (
          <p role="status" className="text-ink-muted text-xs">
            {pinMsg}
          </p>
        ) : null}
      </form>

      <div className="flex flex-wrap items-center gap-4 text-xs">
        <a
          href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-wine inline-flex items-center gap-1.5 underline underline-offset-4"
        >
          <MessageCircle className="size-3.5" aria-hidden />
          Share on WhatsApp
        </a>
        <span className="text-ink-muted">
          7-day returns on ready-to-ship pieces · Quality checked before dispatch
        </span>
      </div>
    </div>
  );
}
