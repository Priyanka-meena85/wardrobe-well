import type { Metadata } from "next";
import { Suspense } from "react";
import { FilterDrawer } from "@/components/shop/filter-drawer";
import { CatalogueEmpty } from "@/components/storefront/catalogue-empty";
import { PageHero } from "@/components/storefront/page-hero";

export const metadata: Metadata = {
  title: "Shop",
  description: "Shop sarees, lehengas, Anarkalis and kurta sets from wardrobe well.",
};

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** Reads the query string at request time, so it sits behind Suspense. */
async function ActiveFilters({
  searchParams,
}: {
  searchParams: PageProps<"/shop">["searchParams"];
}) {
  const sp = await searchParams;
  const active = ["category", "type", "occasion", "sort"]
    .map((k) => [k, first(sp[k])] as const)
    .filter((entry): entry is readonly [string, string] => !!entry[1]);
  if (active.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-2" aria-label="Active filters">
      {active.map(([k, v]) => (
        <li key={k} className="bg-wine-50 text-wine rounded-full px-3 py-1 text-sm">
          {k}: {v.slice(0, 40)}
        </li>
      ))}
    </ul>
  );
}

export default function ShopPage(props: PageProps<"/shop">) {
  return (
    <>
      <PageHero
        eyebrow="All collections"
        title="Shop"
        intro="Sarees, lehengas, Anarkalis and kurta sets."
        crumbs={[{ label: "Home", href: "/" }, { label: "Shop" }]}
      />
      <div className="container-page space-y-8 py-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Suspense fallback={<div className="h-8" />}>
            <ActiveFilters searchParams={props.searchParams} />
          </Suspense>
          <FilterDrawer>
            <p className="text-ink-muted text-sm">
              Size, price, colour, fabric and occasion filters arrive with the catalogue.
            </p>
          </FilterDrawer>
        </div>
        <CatalogueEmpty />
      </div>
    </>
  );
}
