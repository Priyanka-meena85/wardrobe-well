import Link from "next/link";
import { MaskReveal, Reveal, Stagger, StaggerItem } from "@/components/animations/reveal";
import { Parallax } from "@/components/animations/parallax";
import { Hero } from "@/components/layout/hero";
import { CollectionRail } from "@/components/storefront/collection-rail";
import { ButtonLink } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { categories, occasions } from "@/modules/cms/content";

const services = [
  {
    title: "Made to measure",
    body: "Share your measurements and we stitch your outfit after you order.",
    href: "/collections/made-to-measure",
  },
  {
    title: "Personal styling",
    body: "Tell us the occasion and we will suggest the look.",
    href: "/stylist",
  },
  {
    title: "Size guide",
    body: "Measure once and choose with confidence.",
    href: "/pages/size-guide",
  },
];

const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: siteConfig.name,
  slogan: siteConfig.tagline,
  description: siteConfig.description,
  email: siteConfig.supportEmail,
};

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(organizationJsonLd).replace(/</g, "\\u003c"),
        }}
      />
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
            <StaggerItem key={c.slug}>
              <MaskReveal>
                <Link
                  href={`/category/${c.slug}`}
                  className="group from-wine-100 to-ivory-dark hover:from-wine hover:to-wine-deep flex aspect-[4/5] flex-col justify-end rounded-lg bg-gradient-to-br p-5 transition-colors duration-500"
                >
                  <span className="eyebrow group-hover:!text-gold-light">
                    {c.tagline}
                  </span>
                  <span className="font-heading text-wine-deep group-hover:text-ivory mt-1 text-xl">
                    {c.name}
                  </span>
                </Link>
              </MaskReveal>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      <section aria-labelledby="collections" className="container-page mt-24">
        <Reveal>
          <p className="eyebrow">Collections</p>
          <h2
            id="collections"
            className="font-display text-wine mt-2 text-4xl sm:text-5xl"
          >
            Stories worth wearing
          </h2>
        </Reveal>
        <CollectionRail />
      </section>

      <section aria-labelledby="occasions" className="bg-ivory-dark mt-24 py-16">
        <div className="container-page">
          <Reveal className="text-center">
            <p className="eyebrow">Occasion finder</p>
            <h2
              id="occasions"
              className="font-display text-wine mt-2 text-4xl sm:text-5xl"
            >
              What are you celebrating?
            </h2>
          </Reveal>
          <ul className="mt-8 flex flex-wrap justify-center gap-3">
            {occasions.map((o) => (
              <li key={o.slug}>
                <ButtonLink href={`/shop?occasion=${o.slug}`} variant="outline" size="lg">
                  {o.label}
                </ButtonLink>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section
        aria-labelledby="craft"
        className="bg-wine-deep text-ivory relative mt-24 overflow-hidden"
      >
        <Parallax className="absolute inset-0" distance={80}>
          <div
            aria-hidden
            className="size-full scale-125 bg-[radial-gradient(circle_at_20%_30%,rgba(179,147,90,0.35),transparent_50%),radial-gradient(circle_at_80%_70%,rgba(118,47,58,0.9),transparent_55%)]"
          />
        </Parallax>
        <div className="container-page relative py-24">
          <Reveal className="max-w-2xl">
            <p className="eyebrow !text-gold-light">Craftsmanship</p>
            <h2 id="craft" className="font-display mt-2 text-5xl sm:text-6xl">
              Tradition, reimagined
            </h2>
            <p className="text-ivory/80 mt-5 text-lg leading-relaxed">
              Embroidery, weaves and finishing reviewed piece by piece, so what reaches
              you is made to last.
            </p>
            <ButtonLink href="/pages/craft" variant="gold" size="lg" className="mt-8">
              Our craft
            </ButtonLink>
          </Reveal>
        </div>
      </section>

      <section aria-labelledby="services" className="container-page mt-24">
        <h2 id="services" className="sr-only">
          Services
        </h2>
        <Stagger className="grid gap-4 md:grid-cols-3">
          {services.map((s) => (
            <StaggerItem key={s.title}>
              <Link
                href={s.href}
                className="group border-line bg-surface hover:shadow-soft block h-full rounded-lg border p-6 transition-shadow"
              >
                <h3 className="font-heading text-wine text-xl">{s.title}</h3>
                <p className="text-ink-muted mt-2 text-sm leading-relaxed">{s.body}</p>
                <span className="text-wine mt-4 inline-block text-sm underline-offset-4 group-hover:underline">
                  Learn more
                </span>
              </Link>
            </StaggerItem>
          ))}
        </Stagger>
      </section>
    </>
  );
}
