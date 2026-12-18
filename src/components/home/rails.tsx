import { connection } from "next/server";
import { ProductCard } from "@/components/product/product-card";
import { ProductGrid, ProductGridSkeleton } from "@/components/product/product-grid";
import { Skeleton } from "@/components/ui/skeleton";
import { listProducts } from "@/modules/catalogue/catalogue.service";
import { listQuerySchema } from "@/modules/catalogue/schemas";

async function load(q: Record<string, unknown>) {
  await connection();
  try {
    return (await listProducts(listQuerySchema.parse(q))).items;
  } catch (e) {
    console.error("[home] rail failed", e instanceof Error ? e.message : e);
    return [];
  }
}

export async function NewArrivalsRail() {
  const items = await load({ flag: "new", sort: "newest", limit: 8 });
  return items.length ? <ProductGrid products={items} /> : null;
}
export async function BestsellersRail() {
  const items = await load({ flag: "bestseller", sort: "popular", limit: 8 });
  return items.length ? <ProductGrid products={items} /> : null;
}

/** Horizontally scrollable: swipe on touch, scroll or arrow keys on desktop. */
export async function TrendingRail() {
  const items = await load({ sort: "popular", limit: 12 });
  if (!items.length) return null;
  return (
    <div
      tabIndex={0}
      role="region"
      aria-label="Trending products, scroll horizontally"
      className="-mx-4 flex snap-x snap-mandatory [scrollbar-width:thin] gap-4 overflow-x-auto px-4 pb-4 sm:mx-0 sm:px-0"
    >
      {items.map((p) => (
        <div key={p.id} className="w-[62%] shrink-0 snap-start sm:w-[30%] lg:w-[22%]">
          <ProductCard
            product={{ ...p, badge: p.badge ?? (p.isNew ? "New" : undefined) }}
          />
        </div>
      ))}
    </div>
  );
}

export const RailSkeleton = () => <ProductGridSkeleton count={8} />;
export const TrendingSkeleton = () => (
  <div className="flex gap-4 overflow-hidden">
    {Array.from({ length: 5 }, (_, i) => (
      <div key={i} className="w-[62%] shrink-0 space-y-3 sm:w-[22%]">
        <Skeleton className="aspect-[4/5] w-full" />
        <Skeleton className="h-4 w-3/4" />
      </div>
    ))}
  </div>
);
