import { Search } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductGridSkeleton } from "@/components/product/product-grid";
import { ShopCategoryRail } from "@/components/storefront/shop-category-rail";
import { PageHero } from "@/components/storefront/page-hero";
import { ProductListing } from "@/components/storefront/product-listing";
import { Input } from "@/components/ui/field";

export const metadata: Metadata = {
  title: "Shop",
  description:
    "Shop 3-piece and 2-piece suit sets, co-ord sets, kurtis, bottom wear and festive wear from HOUSE OF D'SEEHRA.",
};

export default function ShopPage(props: PageProps<"/shop">) {
  return (
    <>
      <PageHero
        eyebrow="All collections"
        title="Shop"
        intro="3-piece and 2-piece suit sets, co-ord sets, kurtis, bottom wear and festive wear."
        crumbs={[{ label: "Home", href: "/" }, { label: "Shop" }]}
        image="/images/site/cat-ethnic-coord-sets.jpg"
      />
      <div className="container-page space-y-10 py-10">
        <ShopCategoryRail />
        <form
          action="/shop"
          role="search"
          className="border-line bg-surface shadow-soft focus-within:border-wine flex max-w-xl items-center gap-2 rounded-full border px-2 py-2 pl-5 transition-colors"
        >
          <Search className="text-ink-muted size-4 shrink-0" aria-hidden />
          <label htmlFor="shop-q" className="sr-only">
            Search products
          </label>
          <Input
            id="shop-q"
            name="q"
            type="search"
            placeholder="Search kurti, co-ord, sharara…"
            maxLength={100}
            className="h-9 border-none bg-transparent px-0 shadow-none focus-visible:border-none focus-visible:ring-0"
          />
          <button
            type="submit"
            className="bg-wine text-ivory hover:bg-wine-deep shrink-0 rounded-full px-5 py-2 text-sm font-medium transition-colors"
          >
            Search
          </button>
        </form>
        <Suspense fallback={<ProductGridSkeleton />}>
          <ProductListing searchParams={props.searchParams} basePath="/shop" />
        </Suspense>
      </div>
    </>
  );
}
