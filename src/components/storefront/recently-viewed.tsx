"use client";

import { useEffect, useSyncExternalStore } from "react";
import { ProductCard, type ProductCardData } from "@/components/product/product-card";
import { getRecentlyViewed, recordRecentlyViewed } from "@/stores/recently-viewed-store";

export function TrackRecentlyViewed({ product }: { product: ProductCardData }) {
  useEffect(() => {
    recordRecentlyViewed(product);
    window.dispatchEvent(new Event("ww:recently-viewed"));
  }, [product]);
  return null;
}

const EMPTY: ProductCardData[] = [];
let cachedRaw: string | null = null;
let cachedParsed: ProductCardData[] = EMPTY;

function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener("ww:recently-viewed", cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener("ww:recently-viewed", cb);
  };
}

function getSnapshot(): ProductCardData[] {
  if (typeof window === "undefined") return EMPTY;
  try {
    const raw = localStorage.getItem("ww_recently_viewed");
    if (raw === cachedRaw) return cachedParsed;
    cachedRaw = raw;
    cachedParsed = getRecentlyViewed();
    return cachedParsed;
  } catch {
    return EMPTY;
  }
}

export function RecentlyViewed({
  excludeSlug,
  title = "Recently viewed",
}: {
  excludeSlug?: string;
  title?: string;
}) {
  const all = useSyncExternalStore(subscribe, getSnapshot, () => EMPTY);
  const items = all.filter((p) => p.slug !== excludeSlug);

  if (items.length === 0) return null;

  return (
    <section aria-labelledby="recently-viewed" className="container-page mt-20">
      <p className="eyebrow">Your browsing history</p>
      <h2
        id="recently-viewed"
        className="font-display text-wine mt-2 text-3xl sm:text-4xl"
      >
        {title}
      </h2>
      <ul className="mt-8 grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-4">
        {items.slice(0, 4).map((p) => (
          <li key={p.slug}>
            <ProductCard product={p} />
          </li>
        ))}
      </ul>
    </section>
  );
}
