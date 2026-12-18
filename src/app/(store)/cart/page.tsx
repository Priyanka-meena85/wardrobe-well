import type { Metadata } from "next";
import { CartPage } from "@/components/cart/cart-page";
import { PageHero } from "@/components/storefront/page-hero";

export const metadata: Metadata = { title: "Your bag", robots: { index: false } };

export default function Page() {
  return (
    <>
      <PageHero
        eyebrow="Shopping"
        title="Your bag"
        crumbs={[{ label: "Home", href: "/" }, { label: "Your bag" }]}
      />
      <div className="container-page py-10">
        <CartPage />
      </div>
    </>
  );
}
