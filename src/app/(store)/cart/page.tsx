import type { Metadata } from "next";
import { ComingSoon } from "@/components/storefront/coming-soon";

export const metadata: Metadata = { title: "Your bag" };

export default function Page() {
  return (
    <ComingSoon
      title="Your bag"
      message="Your shopping bag arrives with the shopping engine."
    />
  );
}
