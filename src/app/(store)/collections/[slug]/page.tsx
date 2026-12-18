import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Reveal } from "@/components/animations/reveal";
import { Suspense } from "react";
import { ProductGridSkeleton } from "@/components/product/product-grid";
import { ProductListing } from "@/components/storefront/product-listing";
import { PageHero } from "@/components/storefront/page-hero";
import { collections, getCollection } from "@/modules/cms/content";

export function generateStaticParams() {
  return collections.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/collections/[slug]">): Promise<Metadata> {
  const c = getCollection((await params).slug);
  return c ? { title: c.seo.title, description: c.seo.description } : {};
}

export default async function CollectionPage(props: PageProps<"/collections/[slug]">) {
  const collection = getCollection((await props.params).slug);
  if (!collection) notFound();

  return (
    <>
      <PageHero
        eyebrow={collection.eyebrow}
        title={collection.name}
        intro={collection.intro}
        crumbs={[
          { label: "Home", href: "/" },
          { label: "Collections" },
          { label: collection.name },
        ]}
      />
      <div className="container-page py-12">
        <Reveal className="text-ink max-w-2xl space-y-4 text-lg leading-relaxed">
          {collection.story.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </Reveal>
        <div className="mt-12">
          <Suspense fallback={<ProductGridSkeleton />}>
            <ProductListing
              searchParams={props.searchParams}
              fixed={{ collection: collection.slug }}
              basePath={`/collections/${collection.slug}`}
              emptyLabel="pieces"
            />
          </Suspense>
        </div>
      </div>
    </>
  );
}
