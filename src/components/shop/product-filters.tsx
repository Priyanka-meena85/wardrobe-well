"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { cn } from "@/lib/utils";
import type { Facets } from "@/modules/catalogue/types";

const COLOR_PREVIEW_COUNT = 12;

const SORTS = [
  { value: "", label: "Featured" },
  { value: "newest", label: "Newest" },
  { value: "bestselling", label: "Bestselling" },
  { value: "rating", label: "Highest rated" },
  { value: "popular", label: "Most reviewed" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
];

/**
 * Filters live in the URL, so results are server-rendered, shareable and work
 * with the back button. Each change resets pagination.
 */
export function ProductFilters({
  facets,
  idPrefix,
}: {
  facets: Facets;
  idPrefix: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [min, setMin] = useState(sp.get("minPrice") ?? "");
  const [max, setMax] = useState(sp.get("maxPrice") ?? "");
  const [showAllColors, setShowAllColors] = useState(false);

  function push(mutate: (p: URLSearchParams) => void) {
    const next = new URLSearchParams(sp.toString());
    mutate(next);
    next.delete("page");
    startTransition(() =>
      router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false }),
    );
  }

  const listValue = (key: string) => (sp.get(key) ?? "").split(",").filter(Boolean);
  function toggle(key: string, value: string) {
    push((p) => {
      const cur = new Set((p.get(key) ?? "").split(",").filter(Boolean));
      if (cur.has(value)) cur.delete(value);
      else cur.add(value);
      if (cur.size) p.set(key, [...cur].join(","));
      else p.delete(key);
    });
  }
  const setOrClear = (key: string, value: string) =>
    push((p) => (value ? p.set(key, value) : p.delete(key)));

  const activeCount = [
    "size",
    "color",
    "fabric",
    "occasion",
    "madeToOrder",
    "onSale",
    "minPrice",
    "maxPrice",
  ].filter((k) => sp.get(k)).length;
  const sizes = listValue("size");
  const colors = listValue("color");
  const field = "mb-2 block text-sm font-medium text-ink";
  const select = "h-11 w-full rounded-md border border-line bg-surface px-3 text-sm";

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        push((p) => {
          if (min) p.set("minPrice", min);
          else p.delete("minPrice");
          if (max) p.set("maxPrice", max);
          else p.delete("maxPrice");
        });
      }}
      className={cn("space-y-6 transition-opacity", pending && "opacity-60")}
      aria-busy={pending}
    >
      <div>
        <label htmlFor={`${idPrefix}-sort`} className={field}>
          Sort by
        </label>
        <select
          id={`${idPrefix}-sort`}
          className={select}
          value={sp.get("sort") ?? ""}
          onChange={(e) => setOrClear("sort", e.target.value)}
        >
          {SORTS.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </div>

      {facets.sizes.length ? (
        <fieldset>
          <legend className={field}>Size</legend>
          <div className="flex flex-wrap gap-2">
            {facets.sizes.map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={sizes.includes(s)}
                onClick={() => toggle("size", s)}
                className={cn(
                  "h-10 min-w-11 rounded-md border px-3 text-sm",
                  sizes.includes(s)
                    ? "border-wine bg-wine text-ivory"
                    : "border-line hover:border-wine",
                )}
              >
                {s}
              </button>
            ))}
          </div>
        </fieldset>
      ) : null}

      {facets.colors.length ? (
        <fieldset>
          <legend className={field}>Colour</legend>
          <div className="flex flex-wrap gap-2">
            {(showAllColors || facets.colors.length <= COLOR_PREVIEW_COUNT
              ? facets.colors
              : facets.colors.filter(
                  (c, i) => i < COLOR_PREVIEW_COUNT || colors.includes(c.name),
                )
            ).map((c) => (
              <button
                key={c.name}
                type="button"
                aria-pressed={colors.includes(c.name)}
                onClick={() => toggle("color", c.name)}
                className={cn(
                  "flex h-10 items-center gap-2 rounded-md border px-3 text-sm",
                  colors.includes(c.name)
                    ? "border-wine bg-wine-50"
                    : "border-line hover:border-wine",
                )}
              >
                {c.hex ? (
                  <span
                    aria-hidden
                    className="border-line size-4 rounded-full border"
                    style={{ background: c.hex }}
                  />
                ) : null}
                {c.name}
              </button>
            ))}
          </div>
          {facets.colors.length > COLOR_PREVIEW_COUNT ? (
            <Button
              type="button"
              variant="link"
              size="sm"
              className="mt-2 px-0"
              onClick={() => setShowAllColors((v) => !v)}
            >
              {showAllColors
                ? "Show fewer colours"
                : `Show all ${facets.colors.length} colours`}
            </Button>
          ) : null}
        </fieldset>
      ) : null}

      {facets.fabrics.length ? (
        <div>
          <label htmlFor={`${idPrefix}-fabric`} className={field}>
            Fabric
          </label>
          <select
            id={`${idPrefix}-fabric`}
            className={select}
            value={sp.get("fabric") ?? ""}
            onChange={(e) => setOrClear("fabric", e.target.value)}
          >
            <option value="">All fabrics</option>
            {facets.fabrics.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </div>
      ) : null}

      {facets.occasions.length ? (
        <div>
          <label htmlFor={`${idPrefix}-occasion`} className={field}>
            Occasion
          </label>
          <select
            id={`${idPrefix}-occasion`}
            className={`${select} capitalize`}
            value={sp.get("occasion") ?? ""}
            onChange={(e) => setOrClear("occasion", e.target.value)}
          >
            <option value="">All occasions</option>
            {facets.occasions.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        </div>
      ) : null}

      {facets.price ? (
        <fieldset>
          <legend className={field}>Price (₹)</legend>
          <div className="flex items-center gap-2">
            <Input
              aria-label="Minimum price"
              inputMode="numeric"
              placeholder={String(Math.floor(facets.price.min / 100))}
              value={min}
              onChange={(e) => setMin(e.target.value.replace(/\D/g, ""))}
            />
            <span aria-hidden>–</span>
            <Input
              aria-label="Maximum price"
              inputMode="numeric"
              placeholder={String(Math.ceil(facets.price.max / 100))}
              value={max}
              onChange={(e) => setMax(e.target.value.replace(/\D/g, ""))}
            />
          </div>
          <Button type="submit" variant="outline" size="sm" className="mt-2">
            Apply price
          </Button>
        </fieldset>
      ) : null}

      <div>
        <label htmlFor={`${idPrefix}-mto`} className={field}>
          Availability
        </label>
        <select
          id={`${idPrefix}-mto`}
          className={select}
          value={sp.get("madeToOrder") ?? ""}
          onChange={(e) => setOrClear("madeToOrder", e.target.value)}
        >
          <option value="">All pieces</option>
          <option value="false">Ready to ship</option>
          <option value="true">Made to order</option>
        </select>
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={sp.get("onSale") === "1" || sp.get("onSale") === "true"}
          onChange={(e) => setOrClear("onSale", e.target.checked ? "1" : "")}
        />
        Offers &amp; sale only
      </label>

      {activeCount > 0 ? (
        <Button
          type="button"
          variant="link"
          onClick={() => {
            setMin("");
            setMax("");
            push((p) =>
              [
                "size",
                "color",
                "fabric",
                "occasion",
                "madeToOrder",
                "onSale",
                "minPrice",
                "maxPrice",
              ].forEach((k) => p.delete(k)),
            );
          }}
        >
          Clear all filters ({activeCount})
        </Button>
      ) : null}
    </form>
  );
}
