import type { Metadata } from "next";
import { VirtualTryOn } from "@/components/storefront/virtual-try-on";

export const metadata: Metadata = {
  title: "Virtual Try-On",
  description:
    "Preview HOUSE OF D'SEEHRA suit sets, co-ord sets and festive wear on your photo.",
};

export default function TryOnPage() {
  return (
    <div className="container-page py-14">
      <p className="eyebrow">AI Studio</p>
      <h1 className="font-display text-wine mt-2 mb-3 text-4xl sm:text-5xl">
        Virtual Try-On
      </h1>
      <p className="text-ink-muted mb-10 max-w-2xl">
        Upload a photo, choose an outfit from our collection, and compare the look before
        ordering.
      </p>
      <VirtualTryOn />
    </div>
  );
}
