import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductGrid, ProductGridSkeleton } from "@/components/product/product-grid";
import { PageHero } from "@/components/storefront/page-hero";
import { ButtonLink } from "@/components/ui/button";
import { getCurrentUser } from "@/modules/auth/dal";
import { getWishlist } from "@/modules/cart/wishlist.service";

export const metadata: Metadata = { title: "Wishlist", robots: { index: false } };

async function Saved() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <div className="py-16 text-center">
        <p className="text-ink-muted">Sign in to see the outfits you have saved.</p>
        <ButtonLink href="/login?next=/wishlist" className="mt-6">
          Sign in
        </ButtonLink>
      </div>
    );
  }
  const { items } = await getWishlist(user.id);
  if (items.length === 0) {
    return (
      <div className="py-16 text-center">
        <p className="text-ink-muted">Nothing saved yet. Tap the heart on any outfit.</p>
        <ButtonLink href="/shop" className="mt-6">
          Browse the collection
        </ButtonLink>
      </div>
    );
  }
  return <ProductGrid products={items} />;
}

export default function Page() {
  return (
    <>
      <PageHero
        eyebrow="Saved"
        title="Your wishlist"
        crumbs={[{ label: "Home", href: "/" }, { label: "Wishlist" }]}
      />
      <div className="container-page py-10">
        <Suspense fallback={<ProductGridSkeleton />}>
          <Saved />
        </Suspense>
      </div>
    </>
  );
}
