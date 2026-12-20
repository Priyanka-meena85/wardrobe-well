import Link from "next/link";
import { Stagger, StaggerItem } from "@/components/animations/reveal";
import { CloudImage } from "@/components/ui/cloud-image";

const CATEGORIES = [
  { label: "3-Piece Sets", slug: "3-piece-suit-sets", image: "/images/site/cat-3-piece-suit-sets.jpg" },
  { label: "2-Piece Sets", slug: "2-piece-suit-sets", image: "/images/site/cat-2-piece-suit-sets.jpg" },
  { label: "Co-ord Sets", slug: "ethnic-coord-sets", image: "/images/site/cat-ethnic-coord-sets.jpg" },
  { label: "Kurtis", slug: "kurtis-tunics", image: "/images/site/cat-kurtis-tunics.jpg" },
  { label: "Bottom Wear", slug: "bottom-wear", image: "/images/site/cat-bottom-wear.jpg" },
  { label: "Festive Wear", slug: "festive-occasion-wear", image: "/images/site/cat-festive-occasion-wear.jpg" },
  { label: "Fusion Wear", slug: "fusion-ethnic-wear", image: "/images/site/cat-fusion-ethnic-wear.jpg" },
  { label: "Dupattas", slug: "dupattas", image: "/images/site/cat-dupattas.jpg" },
] as const;

/** Quick visual jump into the catalogue's main categories, shown above the shop toolbar. */
export function ShopCategoryRail() {
  return (
    <Stagger className="-mx-4 flex gap-4 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
      {CATEGORIES.map((c) => (
        <StaggerItem key={c.slug} className="shrink-0">
          <Link
            href={`/category/${c.slug}`}
            className="group flex w-24 flex-col items-center gap-2 text-center sm:w-28"
          >
            <span className="border-line group-hover:border-wine bg-ivory-dark relative block size-20 overflow-hidden rounded-full border-2 shadow-sm transition-colors sm:size-24">
              <CloudImage
                src={c.image}
                alt=""
                fill
                sizes="96px"
                className="object-cover transition-transform duration-500 group-hover:scale-110"
              />
            </span>
            <span className="text-ink group-hover:text-wine text-xs font-medium transition-colors sm:text-sm">
              {c.label}
            </span>
          </Link>
        </StaggerItem>
      ))}
    </Stagger>
  );
}
