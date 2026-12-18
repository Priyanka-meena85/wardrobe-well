import type { Metadata } from "next";
import { ComingSoon } from "@/components/storefront/coming-soon";

export const metadata: Metadata = { title: "Wishlist" };

export default function Page() {
  return (
    <ComingSoon
      title="Wishlist"
      message="Saved outfits will live here once the shopping engine is built."
    />
  );
}
