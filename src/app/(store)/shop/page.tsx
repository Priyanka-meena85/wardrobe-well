import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductGridSkeleton } from "@/components/product/product-grid";
import { PageHero } from "@/components/storefront/page-hero";
import { ProductListing } from "@/components/storefront/product-listing";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";

export const metadata: Metadata = {
  title: "Shop",
  description: "Shop sarees, lehengas, Anarkalis and kurta sets from HOUSE OF D'SEEHRA.",
};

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
        <form action="/shop" role="search" className="flex max-w-xl gap-2">
          <label htmlFor="shop-q" className="sr-only">
            Search products
          </label>
          <Input
            id="shop-q"
            name="q"
            type="search"
            placeholder="Search silk, anarkali, zari…"
            maxLength={100}
          />
          <Button type="submit">Search</Button>
        </form>
        <Suspense fallback={<ProductGridSkeleton />}>
          <ProductListing searchParams={props.searchParams} basePath="/shop" />
        </Suspense>
      </div>
    </>
  );
}
