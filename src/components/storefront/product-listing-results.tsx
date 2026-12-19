"use client";

import { LayoutGrid, List } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { PriceDisplay } from "@/components/product/price-display";
import { ProductGrid } from "@/components/product/product-grid";
import { WishlistButton } from "@/components/shop/wishlist-button";
import { Badge } from "@/components/ui/badge";
import { CloudImage } from "@/components/ui/cloud-image";
import { localProductFallback } from "@/lib/media/cloudinary-url";
import { cn } from "@/lib/utils";
import type { ProductListItem } from "@/modules/catalogue/types";

export function ProductListingResults({ products }: { products: ProductListItem[] }) {
  const [view, setView] = useState<"grid" | "list">("grid");

  return (
    <div className="space-y-4">
      {/* pr-14 keeps these clear of the fixed WhatsApp button, which sits at the same right edge. */}
      <div className="flex justify-end gap-1 pr-14">
        <button
          type="button"
          aria-label="Grid view"
          aria-pressed={view === "grid"}
          onClick={() => setView("grid")}
          className={cn(
            "inline-flex size-9 items-center justify-center rounded-md border text-sm",
            view === "grid"
              ? "border-wine bg-wine text-ivory"
              : "border-line text-ink-muted hover:border-wine",
          )}
        >
          <LayoutGrid className="size-4" />
        </button>
        <button
          type="button"
          aria-label="List view"
          aria-pressed={view === "list"}
          onClick={() => setView("list")}
          className={cn(
            "inline-flex size-9 items-center justify-center rounded-md border text-sm",
            view === "list"
              ? "border-wine bg-wine text-ivory"
              : "border-line text-ink-muted hover:border-wine",
          )}
        >
          <List className="size-4" />
        </button>
      </div>

      {view === "grid" ? (
        <ProductGrid products={products} />
      ) : (
        <ul className="divide-line border-line bg-surface divide-y rounded-lg border">
          {products.map((p) => (
            <li
              key={p.id}
              className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center"
            >
              <Link
                href={`/products/${p.slug}`}
                className="bg-ivory-dark relative aspect-[3/4] w-28 shrink-0 overflow-hidden rounded-md"
              >
                <CloudImage
                  src={p.imagePublicId ?? localProductFallback(p.slug)}
                  alt={p.name}
                  fill
                  sizes="112px"
                  className="object-cover"
                />
              </Link>
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  {p.categoryLabel ? <p className="eyebrow">{p.categoryLabel}</p> : null}
                  {p.badge ? <Badge tone="gold">{p.badge}</Badge> : null}
                  {p.madeToOrder ? <Badge>Made to order</Badge> : null}
                </div>
                <Link
                  href={`/products/${p.slug}`}
                  className="font-heading text-wine block text-xl hover:underline"
                >
                  {p.name}
                </Link>
                <PriceDisplay mrp={p.mrp} selling={p.selling} />
                {p.ratingCount > 0 ? (
                  <p className="text-ink-muted text-xs">
                    ★ {p.ratingAverage.toFixed(1)} ({p.ratingCount} reviews)
                  </p>
                ) : null}
              </div>
              <div className="flex items-center gap-2">
                <WishlistButton
                  productId={p.id}
                  label={p.name}
                  className="border-line border"
                />
                <Link
                  href={`/products/${p.slug}`}
                  className="border-wine text-wine hover:bg-wine hover:text-ivory rounded-md border px-4 py-2 text-sm transition-colors"
                >
                  Select size
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
