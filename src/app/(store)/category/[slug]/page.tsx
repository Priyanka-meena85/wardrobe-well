import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ProductGridSkeleton } from "@/components/product/product-grid";
import { ProductListing } from "@/components/storefront/product-listing";
import { PageHero } from "@/components/storefront/page-hero";
import { Skeleton } from "@/components/ui/skeleton";
import { connectToDatabase } from "@/lib/db/mongoose";
import { CategoryModel } from "@/models";
import { categories, getCategory } from "@/modules/cms/content";

async function resolveCategory(slug: string) {
  const cms = getCategory(slug);
  if (cms) return cms;
  await connection();
  try {
    await connectToDatabase();
    const doc = await CategoryModel.findOne({ slug, status: "ACTIVE" }).lean();
    if (!doc) return null;
    return {
      slug: doc.slug,
      name: doc.name,
      tagline: "Curated Category",
      intro: doc.description ?? `Explore ${doc.name} crafted by HOUSE OF D'SEEHRA.`,
      subcategories: [] as string[],
      seo: {
        title: doc.seo?.title ?? doc.name,
        description:
          doc.seo?.description ??
          doc.description ??
          `Shop ${doc.name} at HOUSE OF D'SEEHRA.`,
      },
    };
  } catch {
    return null;
  }
}

export function generateStaticParams() {
  return categories.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/category/[slug]">): Promise<Metadata> {
  const category = await resolveCategory((await params).slug);
  if (!category) return {};
  return { title: category.seo.title, description: category.seo.description };
}

async function CategoryContent({
  params,
  searchParams,
}: {
  params: PageProps<"/category/[slug]">["params"];
  searchParams: PageProps<"/category/[slug]">["searchParams"];
}) {
  const category = await resolveCategory((await params).slug);
  if (!category) notFound();

  return (
    <>
      <PageHero
        eyebrow={category.tagline}
        title={category.name}
        intro={category.intro}
        crumbs={[
          { label: "Home", href: "/" },
          { label: "Shop", href: "/shop" },
          { label: category.name },
        ]}
      />
      <div className="container-page py-10">
        {category.subcategories.length > 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <ul className="flex flex-wrap gap-2" aria-label="Browse by type">
              {category.subcategories.map((s) => (
                <li key={s}>
                  <Link
                    href={`/shop?category=${category.slug}&type=${encodeURIComponent(s.toLowerCase())}`}
                    className="border-line text-ink hover:border-wine hover:text-wine rounded-full border px-4 py-1.5 text-sm"
                  >
                    {s}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        <div className="mt-10">
          <Suspense fallback={<ProductGridSkeleton />}>
            <ProductListing
              searchParams={searchParams}
              fixed={{ category: category.slug }}
              basePath={`/category/${category.slug}`}
              emptyLabel={category.name.toLowerCase()}
            />
          </Suspense>
        </div>
      </div>
    </>
  );
}

export default function CategoryPage(props: PageProps<"/category/[slug]">) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <CategoryContent params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}
