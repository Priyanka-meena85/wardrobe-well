import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { Parallax } from "@/components/animations/parallax";
import { Reveal, Stagger, StaggerItem } from "@/components/animations/reveal";
import { HeroCarousel } from "@/components/home/hero-carousel";
import { HeroCarouselClient } from "@/components/home/hero-carousel-client";
import { DEFAULT_HERO_SLIDES } from "@/components/home/hero-defaults";
import {
  BestsellersRail,
  NewArrivalsRail,
  RailSkeleton,
  TrendingRail,
  TrendingSkeleton,
} from "@/components/home/rails";
import { Testimonials } from "@/components/home/testimonials";
import { FaqSection } from "@/components/home/faq-section";
import { NewsletterForm } from "@/components/layout/newsletter-form";
import { RecentlyViewed } from "@/components/storefront/recently-viewed";
import { ButtonLink } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { categories, occasions } from "@/modules/cms/content";

const homeCategories = [
  { slug: "3-piece-suit-sets", name: "3-Piece Sets", note: "Kurta, pant and dupatta" },
  { slug: "2-piece-suit-sets", name: "2-Piece Sets", note: "Everyday, elevated" },
  { slug: "ethnic-coord-sets", name: "Co-ord Sets", note: "Matched, modern" },
  { slug: "kurtis-tunics", name: "Kurtis", note: "Effortless everyday craft" },
  { slug: "festive-occasion-wear", name: "Festive Wear", note: "Made for celebrations" },
  { slug: "bottom-wear", name: "Bottom Wear", note: "Paired with precision" },
];

const occasionImages: Record<string, { src: string; note: string }> = {
  "wedding-guest": { src: "occasion-wedding-guest", note: "Dress for the baraat" },
  festive: { src: "occasion-festive", note: "Diwali to Eid" },
  everyday: { src: "occasion-everyday", note: "Light, easy, polished" },
  party: { src: "occasion-party", note: "After-dark glamour" },
  wedding: { src: "occasion-wedding", note: "For the main event" },
};

const gallery = ["a", "b", "c", "d", "e", "f"];

const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3470";

const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: siteConfig.name,
  url: appUrl,
  logo: `${appUrl}/images/brand/icon-512.png`,
  slogan: siteConfig.tagline,
  description: siteConfig.description,
  email: siteConfig.supportEmail,
};

const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: siteConfig.name,
  url: appUrl,
  potentialAction: {
    "@type": "SearchAction",
    target: `${appUrl}/shop?q={search_term_string}`,
    "query-input": "required name=search_term_string",
  },
};

function SectionHead({
  id,
  eyebrow,
  title,
  href,
  cta,
}: {
  id: string;
  eyebrow: string;
  title: string;
  href?: string;
  cta?: string;
}) {
  return (
    <Reveal className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h2 id={id} className="font-display text-wine mt-2 text-4xl sm:text-5xl">
          {title}
        </h2>
      </div>
      {href ? (
        <Link
          href={href}
          className="text-wine text-sm underline-offset-4 hover:underline"
        >
          {cta ?? "View all"}
        </Link>
      ) : null}
    </Reveal>
  );
}

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(organizationJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(websiteJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <Suspense fallback={<HeroCarouselClient slides={DEFAULT_HERO_SLIDES} />}>
        <HeroCarousel />
      </Suspense>

      <section aria-labelledby="shop-by-category" className="container-page mt-20">
        <SectionHead
          id="shop-by-category"
          eyebrow="Shop by category"
          title="Find your silhouette"
        />
        <Stagger className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
          {homeCategories.map((c) => (
            <StaggerItem key={c.slug}>
              <Link
                href={`/category/${c.slug}`}
                className="group bg-ivory-dark relative block aspect-[4/5] overflow-hidden rounded-md"
              >
                <Image
                  src={`/images/products/cat-${c.slug}.jpg`}
                  alt={`${c.name} collection`}
                  fill
                  sizes="(min-width: 1024px) 420px, 50vw"
                  className="ease-brand object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <span
                  aria-hidden
                  className="from-wine-deep/75 absolute inset-0 bg-gradient-to-t via-transparent to-transparent"
                />
                <span className="text-ivory absolute inset-x-4 bottom-4">
                  <span className="eyebrow !text-gold-light block">{c.note}</span>
                  <span className="font-display mt-1 block text-2xl sm:text-3xl">
                    {c.name}
                  </span>
                </span>
              </Link>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      <section aria-labelledby="new-arrivals" className="container-page mt-24">
        <SectionHead
          id="new-arrivals"
          eyebrow="Just in"
          title="New Arrivals"
          href="/shop?flag=new&sort=newest"
        />
        <div className="mt-8">
          <Suspense fallback={<RailSkeleton />}>
            <NewArrivalsRail />
          </Suspense>
        </div>
      </section>

      <section aria-labelledby="bestsellers" className="container-page mt-24">
        <SectionHead
          id="bestsellers"
          eyebrow="Most loved"
          title="Bestsellers"
          href="/shop?sort=popular"
        />
        <div className="mt-8">
          <Suspense fallback={<RailSkeleton />}>
            <BestsellersRail />
          </Suspense>
        </div>
      </section>

      <section
        aria-labelledby="campaign"
        className="bg-wine-deep text-ivory relative mt-24 overflow-hidden"
      >
        <Parallax className="absolute inset-0" distance={70}>
          <Image
            src="/images/site/campaign.jpg"
            alt=""
            fill
            sizes="100vw"
            className="scale-125 object-cover object-right opacity-90"
          />
        </Parallax>
        <div
          aria-hidden
          className="from-wine-deep via-wine-deep/70 absolute inset-0 bg-gradient-to-r to-transparent"
        />
        <div className="container-page relative py-24 sm:py-32">
          <Reveal className="max-w-xl">
            <p className="eyebrow !text-gold-light">The Campaign</p>
            <h2 id="campaign" className="font-display mt-2 text-5xl sm:text-7xl">
              Tradition, Reimagined.
            </h2>
            <p className="text-ivory/85 mt-5 text-lg leading-relaxed">
              Heritage weaves and hand embroidery, cut for the way you live now. Pieces
              made to be worn, loved and passed on.
            </p>
            <ButtonLink
              href="/shop?flag=featured"
              variant="gold"
              size="lg"
              className="mt-8"
            >
              Shop the Edit
            </ButtonLink>
          </Reveal>
        </div>
      </section>

      <section aria-labelledby="occasions" className="container-page mt-24">
        <SectionHead
          id="occasions"
          eyebrow="Shop by occasion"
          title="What are you celebrating?"
        />
        <Stagger className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-5">
          {occasions.map((o) => {
            const img = occasionImages[o.slug]!;
            return (
              <StaggerItem key={o.slug}>
                <Link
                  href={`/shop?occasion=${o.slug}`}
                  className="group bg-ivory-dark relative block aspect-[4/5] overflow-hidden rounded-md"
                >
                  <Image
                    src={`/images/products/${img.src}.jpg`}
                    alt={`${o.label}`}
                    fill
                    sizes="(min-width: 1024px) 240px, (min-width: 768px) 33vw, 50vw"
                    className="ease-brand object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <span
                    aria-hidden
                    className="from-wine-deep/80 absolute inset-0 bg-gradient-to-t via-transparent to-transparent"
                  />
                  <span className="text-ivory absolute inset-x-3 bottom-3">
                    <span className="font-heading block text-lg leading-tight">
                      {o.label}
                    </span>
                    <span className="text-gold-light block text-xs">{img.note}</span>
                  </span>
                </Link>
              </StaggerItem>
            );
          })}
        </Stagger>
      </section>

      <section aria-labelledby="trending" className="container-page mt-24">
        <SectionHead
          id="trending"
          eyebrow="Trending now"
          title="What everyone is wearing"
          href="/shop?sort=popular"
        />
        <div className="mt-8">
          <Suspense fallback={<TrendingSkeleton />}>
            <TrendingRail />
          </Suspense>
        </div>
      </section>

      <section aria-labelledby="story" className="bg-powder mt-24 py-16 sm:py-24">
        <div className="container-page grid items-center gap-10 lg:grid-cols-2">
          <Reveal>
            <div className="relative mx-auto aspect-[4/5] w-full max-w-md overflow-hidden rounded-md">
              <Image
                src="/images/site/story.jpg"
                alt="Editorial portrait of a woman in festive ethnic wear"
                fill
                sizes="(min-width: 1024px) 28rem, 90vw"
                className="object-cover"
              />
            </div>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="eyebrow">Our story</p>
            <h2 id="story" className="font-display text-wine mt-2 text-4xl sm:text-5xl">
              The Art of Indian Elegance
            </h2>
            <div className="text-ink-muted mt-5 max-w-lg space-y-4 leading-relaxed">
              <p>
                HOUSE OF D&apos;SEEHRA began with a simple belief: the clothes our
                grandmothers treasured, the weaves, the zari, the hand embroidery, deserve
                to be worn every day, not only kept for one occasion.
              </p>
              <p>
                We work with weavers and embroiderers across India, choose fabrics that
                feel as good as they look, and cut each piece for the way women dress
                today. Every outfit is checked by hand before it reaches you.
              </p>
            </div>
            <ButtonLink href="/pages/about" variant="outline" size="lg" className="mt-8">
              Read our story
            </ButtonLink>
          </Reveal>
        </div>
      </section>

      <Testimonials />

      <section aria-labelledby="offers-ai" className="container-page mt-20">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="border-gold/40 bg-gold-light/20 rounded-lg border p-8">
            <p className="eyebrow">Seasonal Offers</p>
            <h2
              id="offers-ai"
              className="font-display text-wine mt-2 text-3xl sm:text-4xl"
            >
              Festive Savings &amp; Studio Exclusives
            </h2>
            <p className="text-ink-muted mt-3 text-sm leading-relaxed">
              Explore marked-down silks, Anarkalis and ready-to-ship occasion pieces with
              instant savings.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <ButtonLink href="/shop?onSale=1" variant="primary">
                Shop Offers &amp; Sale
              </ButtonLink>
              <ButtonLink href="/collections/limited-edition" variant="outline">
                Limited Edition
              </ButtonLink>
            </div>
          </div>
          <div className="border-line bg-surface rounded-lg border p-8">
            <p className="eyebrow">AI Style Studio</p>
            <h2 className="font-display text-wine mt-2 text-3xl sm:text-4xl">
              Style &amp; Try On Virtually
            </h2>
            <p className="text-ink-muted mt-3 text-sm leading-relaxed">
              Describe your occasion for curated outfit picks, or preview silhouettes with
              our Virtual Try-On studio.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <ButtonLink href="/stylist" variant="gold">
                AI Fashion Stylist
              </ButtonLink>
              <ButtonLink href="/try-on" variant="outline">
                Virtual Try-On
              </ButtonLink>
            </div>
          </div>
        </div>
        <div className="mt-8 flex flex-wrap items-center gap-2">
          <span className="eyebrow mr-2">All Categories:</span>
          {categories.map((cat) => (
            <Link
              key={cat.slug}
              href={`/category/${cat.slug}`}
              className="border-line hover:border-wine hover:text-wine rounded-full border px-3 py-1 text-xs"
            >
              {cat.name}
            </Link>
          ))}
        </div>
      </section>

      <RecentlyViewed />

      <section aria-labelledby="gallery" className="container-page mt-24">
        <SectionHead
          id="gallery"
          eyebrow="Style inspiration"
          title="The HOUSE OF D'SEEHRA look"
        />
        <Stagger className="mt-8 grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-3 lg:grid-cols-6">
          {gallery.map((g) => (
            <StaggerItem key={g}>
              <div className="group relative aspect-square overflow-hidden rounded-sm">
                <Image
                  src={`/images/site/social-${g}.jpg`}
                  alt=""
                  aria-hidden
                  sizes="(min-width: 1024px) 16vw, 50vw"
                  fill
                  className="ease-brand object-cover transition-transform duration-700 group-hover:scale-110"
                />
              </div>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      <Suspense fallback={null}>
        <FaqSection />
      </Suspense>

      <section aria-labelledby="newsletter" className="container-page mt-24">
        <Reveal className="bg-wine-100 rounded-md px-6 py-14 text-center sm:py-20">
          <p className="eyebrow">Newsletter</p>
          <h2
            id="newsletter"
            className="font-display text-wine mt-2 text-4xl sm:text-5xl"
          >
            Be the First to Discover What’s New
          </h2>
          <p className="text-ink-muted mx-auto mt-3 max-w-md text-sm">
            New arrivals, festive edits and early access, once or twice a month.
          </p>
          <NewsletterForm tone="light" />
        </Reveal>
      </section>
    </>
  );
}
