import type { Metadata } from "next";
import { ComingSoon } from "@/components/storefront/coming-soon";

export const metadata: Metadata = { title: "Personal styling" };

export default function Page() {
  return (
    <ComingSoon
      title="Personal styling"
      message="Our AI stylist and styling requests are on the way."
    />
  );
}
