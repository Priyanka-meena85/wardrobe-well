"use client";

import type { ProductCardData } from "@/components/product/product-card";

const STORAGE_KEY = "ww_recently_viewed";
const MAX_ITEMS = 8;

export function recordRecentlyViewed(item: ProductCardData) {
  if (typeof window === "undefined" || !item.slug) return;
  try {
    const existing = getRecentlyViewed();
    const next = [item, ...existing.filter((p) => p.slug !== item.slug)].slice(
      0,
      MAX_ITEMS,
    );
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* ignore storage errors */
  }
}

export function getRecentlyViewed(): ProductCardData[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
