import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckoutFlow } from "@/components/checkout/checkout-flow";
import { PageHero } from "@/components/storefront/page-hero";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/modules/auth/dal";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

async function Gate() {
  await requireUser("/checkout");
  return <CheckoutFlow />;
}

export default function Page() {
  return (
    <>
      <PageHero
        eyebrow="Checkout"
        title="Checkout"
        crumbs={[
          { label: "Home", href: "/" },
          { label: "Your bag", href: "/cart" },
          { label: "Checkout" },
        ]}
      />
      <div className="container-page py-10">
        <Suspense fallback={<Skeleton className="h-64 w-full" />}>
          <Gate />
        </Suspense>
      </div>
    </>
  );
}
