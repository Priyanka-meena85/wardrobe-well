import Link from "next/link";
import { MaskReveal, Reveal, Stagger, StaggerItem } from "@/components/animations/reveal";
import { Hero } from "@/components/layout/hero";
import { ProductGrid } from "@/components/product/product-grid";
import type { ProductCardData } from "@/components/product/product-card";

/*
 * Foundation milestone: the catalogue API ships in Milestone 3, so the grid
 * below renders clearly labelled placeholder cards from static data. Replace
 * with a real query when products exist; no mock API is involved.
 */
const showcase: ProductCardData[] = [
  {
    slug: "royal-zari-anarkali",
    name: "Royal Zari Anarkali",
    categoryLabel: "Anarkalis",
    mrp: 599900,
    selling: 399900,
    badge: "New",
  },
  {
    slug: "banarasi-silk-saree",
    name: "Banarasi Silk Saree",
    categoryLabel: "Sarees",
    mrp: 849900,
    selling: 849900,
  },
  {
    slug: "embroidered-bridal-lehenga",
    name: "Embroidered Bridal Lehenga",
    categoryLabel: "Lehengas",
    mrp: 1899900,
    selling: 1599900,
  },
  {
    slug: "chikankari-kurta-set",
    name: "Chikankari Kurta Set",
    categoryLabel: "Kurta Sets",
    mrp: 349900,
    selling: 299900,
  },
];

const categories = [
  { label: "Sarees", href: "/category/sarees" },
  { label: "Lehengas", href: "/category/lehengas" },
  { label: "Anarkalis", href: "/category/anarkalis" },
  { label: "Kurta Sets", href: "/category/kurta-sets" },
];

export default function HomePage() {
  return (
    <>
      <Hero />

      <section aria-labelledby="shop-by-category" className="container-page mt-20">
        <Reveal>
          <p className="eyebrow">Shop by category</p>
          <h2
            id="shop-by-category"
            className="font-display text-wine mt-2 text-4xl sm:text-5xl"
          >
            Find your silhouette
          </h2>
        </Reveal>
        <Stagger className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {categories.map((c) => (
            <StaggerItem key={c.href}>
              <MaskReveal>
                <Link
                  href={c.href}
                  className="group from-wine-100 to-ivory-dark hover:from-wine hover:to-wine-deep flex aspect-[4/5] items-end rounded-lg bg-gradient-to-br p-5 transition-colors"
                >
                  <span className="font-heading text-wine-deep group-hover:text-ivory text-xl">
                    {c.label}
                  </span>
                </Link>
              </MaskReveal>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      <section aria-labelledby="featured" className="container-page mt-20">
        <p className="eyebrow">Featured</p>
        <h2 id="featured" className="font-display text-wine mt-2 text-4xl sm:text-5xl">
          Curated for you
        </h2>
        <p className="text-ink-muted mt-2 text-sm">
          Sample pieces shown while the catalogue is being built.
        </p>
        <div className="mt-8">
          <ProductGrid products={showcase} />
        </div>
      </section>
    </>
  );
}
