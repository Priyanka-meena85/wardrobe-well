import type { Metadata } from "next";
import { Suspense } from "react";
import { StylistChat } from "@/components/storefront/stylist-chat";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Personal styling",
  description: "Tell us the occasion and we will suggest pieces from the collection.",
};

export default function Page() {
  return (
    <div className="container-page max-w-5xl py-14">
      <p className="eyebrow">Personal styling</p>
      <h1 className="font-display text-wine mt-2 mb-3 text-4xl sm:text-5xl">
        Your stylist, on call
      </h1>
      <p className="text-ink-muted mb-10 max-w-xl">
        Describe the occasion and your taste. We will suggest pieces that are in stock
        right now.
      </p>
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <StylistChat />
      </Suspense>
    </div>
  );
}
