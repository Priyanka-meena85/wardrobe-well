import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Reveal } from "@/components/animations/reveal";
import { Suspense } from "react";
import { ProductGridSkeleton } from "@/components/product/product-grid";
import { ProductListing } from "@/components/storefront/product-listing";
import { PageHero } from "@/components/storefront/page-hero";
import { Skeleton } from "@/components/ui/skeleton";
import { connectToDatabase } from "@/lib/db/mongoose";
import { CatalogueCollectionModel } from "@/models";
import { collections, getCollection } from "@/modules/cms/content";

async function resolveCollection(slug: string) {
  const cms = getCollection(slug);
  if (cms) return cms;
  await connection();
  try {
    await connectToDatabase();
    const doc = await CatalogueCollectionModel.findOne({ slug, status: "ACTIVE" }).lean();
    if (!doc) return null;
    return {
      slug: doc.slug,
      name: doc.name,
      eyebrow: "Collection",
      intro: doc.description ?? `Discover ${doc.name} at HOUSE OF D'SEEHRA.`,
      story: doc.description ? [doc.description] : [],
      seo: {
        title: doc.name,
        description: doc.description ?? `Shop ${doc.name} at HOUSE OF D'SEEHRA.`,
      },
    };
  } catch {
    return null;
  }
}

export function generateStaticParams() {
  return collections.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/collections/[slug]">): Promise<Metadata> {
  const c = await resolveCollection((await params).slug);
  return c ? { title: c.seo.title, description: c.seo.description } : {};
}

async function CollectionContent({
  params,
  searchParams,
}: {
  params: PageProps<"/collections/[slug]">["params"];
  searchParams: PageProps<"/collections/[slug]">["searchParams"];
}) {
  const collection = await resolveCollection((await params).slug);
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
        {collection.story.length > 0 ? (
          <Reveal className="text-ink max-w-2xl space-y-4 text-lg leading-relaxed">
            {collection.story.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </Reveal>
        ) : null}
        <div className="mt-12">
          <Suspense fallback={<ProductGridSkeleton />}>
            <ProductListing
              searchParams={searchParams}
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

export default function CollectionPage(props: PageProps<"/collections/[slug]">) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <CollectionContent params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}
