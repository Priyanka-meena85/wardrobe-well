import type { Metadata } from "next";
import { Accordion } from "@/components/shop/accordion";
import { FilterDrawer } from "@/components/shop/filter-drawer";
import { SizeSelector } from "@/components/shop/size-selector";
import { WishlistButton } from "@/components/shop/wishlist-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/animations/reveal";

export const metadata: Metadata = {
  title: "Styleguide",
  robots: { index: false, follow: false },
};

const sizes = ["XS", "S", "M", "L", "XL"].map((size) => ({
  size,
  available: size !== "XL",
}));

export default function StyleguidePage() {
  return (
    <div className="container-page space-y-14 py-12">
      <header>
        <p className="eyebrow">Internal</p>
        <h1 className="font-display text-wine mt-2 text-5xl">Component styleguide</h1>
      </header>

      <Reveal>
        <section className="border-line bg-surface space-y-4 rounded-lg border p-6">
          <h2 className="font-heading text-xl">Buttons &amp; badges</h2>
          <div className="flex flex-wrap items-center gap-3">
            <Button>Primary</Button>
            <Button variant="outline">Outline</Button>
            <Button variant="gold">Gold</Button>
            <Badge tone="gold">New</Badge>
            <Badge tone="success">In stock</Badge>
            <WishlistButton label="sample outfit" />
          </div>
        </section>
      </Reveal>

      <Reveal>
        <section className="border-line bg-surface max-w-md space-y-4 rounded-lg border p-6">
          <h2 className="font-heading text-xl">Size selector</h2>
          <SizeSelector sizes={sizes} />
        </section>
      </Reveal>

      <Reveal>
        <section className="border-line bg-surface max-w-xl space-y-4 rounded-lg border p-6">
          <h2 className="font-heading text-xl">Product details accordion</h2>
          <Accordion
            items={[
              {
                title: "Fabric & care",
                content: "Sample copy: pure silk with zari work. Dry clean only.",
              },
              {
                title: "Shipping",
                content: "Sample copy: dispatched within 3 to 5 working days.",
              },
              {
                title: "Returns",
                content: "Sample copy: exchanges accepted within 7 days of delivery.",
              },
            ]}
          />
        </section>
      </Reveal>

      <Reveal>
        <section className="border-line bg-surface space-y-4 rounded-lg border p-6">
          <h2 className="font-heading text-xl">Filter drawer</h2>
          <FilterDrawer>
            <p className="text-ink-muted text-sm">
              Size, price, colour, fabric and occasion filters arrive with the catalogue
              engine.
            </p>
          </FilterDrawer>
        </section>
      </Reveal>
    </div>
  );
}
