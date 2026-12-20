import Link from "next/link";
import { Stagger, StaggerItem } from "@/components/animations/reveal";
import { CloudImage } from "@/components/ui/cloud-image";

const CATEGORIES = [
  { label: "Sarees", slug: "sarees", image: "/images/site/cat-sarees.jpg" },
  { label: "Lehengas", slug: "lehengas", image: "/images/site/cat-lehengas.jpg" },
  { label: "Anarkalis", slug: "anarkalis", image: "/images/site/cat-anarkalis.jpg" },
  { label: "Kurta Sets", slug: "kurta-sets", image: "/images/site/cat-kurta-sets.jpg" },
  { label: "Co-ord Sets", slug: "co-ord-sets", image: "/images/site/cat-co-ord-sets.jpg" },
  { label: "Festive Wear", slug: "festive-wear", image: "/images/site/cat-festive-wear.jpg" },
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
