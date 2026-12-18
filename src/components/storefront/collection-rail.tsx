import Link from "next/link";
import { collections } from "@/modules/cms/content";

/** Horizontal, scroll-snapping collection panels. Native scrolling: touch, trackpad and keyboard all work. */
export function CollectionRail() {
  return (
    <ul
      className="-mx-4 mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0"
      aria-label="Collections"
    >
      {collections.map((c, i) => (
        <li key={c.slug} className="w-[82%] shrink-0 snap-start sm:w-[46%] lg:w-[32%]">
          <Link
            href={`/collections/${c.slug}`}
            className="group bg-wine-deep text-ivory relative flex aspect-[4/5] flex-col justify-end overflow-hidden rounded-lg p-6"
          >
            <span
              aria-hidden
              className={
                i % 2
                  ? "from-gold-dark/60 via-wine to-wine-deep ease-brand absolute inset-0 bg-gradient-to-br transition-transform duration-700 group-hover:scale-110"
                  : "from-wine via-wine-deep to-wine-700 ease-brand absolute inset-0 bg-gradient-to-br transition-transform duration-700 group-hover:scale-110"
              }
            />
            <span className="relative">
              <span className="eyebrow !text-gold-light">{c.eyebrow}</span>
              <span className="font-display mt-2 block text-3xl">{c.name}</span>
              <span className="text-ivory/80 mt-1 block text-sm">{c.intro}</span>
              <span className="border-gold-light text-gold-light mt-4 inline-block border-b pb-0.5 text-sm">
                Explore
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
