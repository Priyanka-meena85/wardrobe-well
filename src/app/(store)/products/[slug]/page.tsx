import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Reveal } from "@/components/animations/reveal";
import { ProductGallery } from "@/components/product/product-gallery";
import { ProductPurchase } from "@/components/product/product-purchase";
import { ReviewForm, Stars } from "@/components/product/review-section";
import { Accordion } from "@/components/shop/accordion";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { Skeleton } from "@/components/ui/skeleton";
import { cloudinaryUrl } from "@/lib/media/cloudinary-url";
import { getPublishedProductBySlug } from "@/modules/catalogue/catalogue.service";
import { listApprovedReviews } from "@/modules/catalogue/review.service";

export async function generateMetadata({
  params,
}: PageProps<"/products/[slug]">): Promise<Metadata> {
  await connection();
  const product = await getPublishedProductBySlug((await params).slug);
  if (!product) return {};
  const image = product.media[0]
    ? cloudinaryUrl(product.media[0].publicId, { width: 1200 })
    : undefined;
  return {
    title: product.seo?.title ?? product.name,
    description: product.seo?.description ?? product.shortDescription,
    openGraph: { images: image ? [image] : undefined },
  };
}

async function ProductContent({
  params,
}: {
  params: PageProps<"/products/[slug]">["params"];
}) {
  await connection();
  const { slug } = await params;
  const product = await getPublishedProductBySlug(slug);
  if (!product) notFound();
  const reviews = await listApprovedReviews(product.id);

  const prices = product.variants.map((v) => v.selling);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.shortDescription ?? product.description,
    sku: product.variants[0]?.sku,
    image: product.media
      .map((m) => cloudinaryUrl(m.publicId, { width: 1200 }))
      .filter(Boolean),
    ...(product.ratingCount > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: product.ratingAverage,
            reviewCount: product.ratingCount,
          },
        }
      : {}),
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: "INR",
      lowPrice: Math.min(...prices) / 100,
      highPrice: Math.max(...prices) / 100,
      offerCount: product.variants.length,
      availability: "https://schema.org/InStock",
    },
  };
  const primaryCat = product.categories[0];

  const details = [
    {
      title: "Description",
      content: product.description ?? product.shortDescription ?? "",
    },
    ...(product.fabric || product.workType
      ? [
          {
            title: "Fabric & work",
            content: [product.fabric, product.workType].filter(Boolean).join(" · "),
          },
        ]
      : []),
    ...(product.careInstructions
      ? [{ title: "Care", content: product.careInstructions }]
      : []),
    {
      title: "Shipping & returns",
      content:
        "Delivery and return details are shown at checkout and on our policy pages.",
    },
  ].filter((d) => d.content);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <div className="container-page py-8">
        <Breadcrumb
          items={[
            { label: "Home", href: "/" },
            ...(primaryCat
              ? [{ label: primaryCat.name, href: `/category/${primaryCat.slug}` }]
              : [{ label: "Shop", href: "/shop" }]),
            { label: product.name },
          ]}
        />
        <div className="mt-8 grid gap-10 lg:grid-cols-[1.1fr_1fr]">
          <ProductGallery
            images={product.media.map((m) => ({ publicId: m.publicId, alt: m.alt }))}
            name={product.name}
          />
          <div className="space-y-6">
            <div>
              {primaryCat ? <p className="eyebrow">{primaryCat.name}</p> : null}
              <h1 className="font-display text-wine mt-1 text-4xl sm:text-5xl">
                {product.name}
              </h1>
              {product.ratingCount > 0 ? (
                <p className="mt-2 flex items-center gap-2 text-sm">
                  <Stars value={product.ratingAverage} />{" "}
                  <span className="text-ink-muted">({product.ratingCount})</span>
                </p>
              ) : null}
              {product.shortDescription ? (
                <p className="text-ink-muted mt-3">{product.shortDescription}</p>
              ) : null}
            </div>
            <ProductPurchase
              productId={product.id}
              name={product.name}
              variants={product.variants}
              madeToOrder={product.isMadeToOrderAvailable}
            />
            <Accordion items={details} />
            <p className="text-ink-muted text-sm">
              Not sure of your size? See the{" "}
              <Link className="text-wine underline" href="/pages/size-guide">
                size guide
              </Link>
              .
            </p>
          </div>
        </div>

        <section
          aria-labelledby="reviews"
          className="border-line mt-20 grid gap-10 border-t pt-12 lg:grid-cols-2"
        >
          <Reveal>
            <h2 id="reviews" className="font-display text-wine text-3xl">
              Reviews
            </h2>
            {reviews.items.length === 0 ? (
              <p className="text-ink-muted mt-3">
                No reviews yet. Be the first to share your thoughts.
              </p>
            ) : (
              <ul className="mt-6 space-y-6">
                {reviews.items.map((r) => (
                  <li key={r.id} className="border-line border-b pb-6">
                    <Stars value={r.rating} />
                    {r.title ? <p className="font-heading mt-1">{r.title}</p> : null}
                    <p className="mt-1 text-sm leading-relaxed">{r.body}</p>
                    <p className="text-ink-muted mt-2 text-xs">
                      {r.authorName}
                      {r.verifiedPurchase ? " · Verified purchase" : ""}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Reveal>
          <Reveal delay={0.1}>
            <h2 className="font-display text-wine text-3xl">Write a review</h2>
            <div className="mt-4">
              <ReviewForm slug={product.slug} />
            </div>
          </Reveal>
        </section>
      </div>
    </>
  );
}

export default function ProductPage(props: PageProps<"/products/[slug]">) {
  return (
    <Suspense
      fallback={
        <div className="container-page py-8">
          <Skeleton className="aspect-[4/3] w-full" />
        </div>
      }
    >
      <ProductContent params={props.params} />
    </Suspense>
  );
}
