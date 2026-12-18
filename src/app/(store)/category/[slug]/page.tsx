import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FilterDrawer } from "@/components/shop/filter-drawer";
import { CatalogueEmpty } from "@/components/storefront/catalogue-empty";
import { PageHero } from "@/components/storefront/page-hero";
import { categories, getCategory } from "@/modules/cms/content";

export function generateStaticParams() {
  return categories.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/category/[slug]">): Promise<Metadata> {
  const category = getCategory((await params).slug);
  if (!category) return {};
  return { title: category.seo.title, description: category.seo.description };
}

export default async function CategoryPage({ params }: PageProps<"/category/[slug]">) {
  const category = getCategory((await params).slug);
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
          <FilterDrawer>
            <p className="text-ink-muted text-sm">
              Size, price, colour, fabric and occasion filters arrive with the catalogue.
            </p>
          </FilterDrawer>
        </div>
        <div className="mt-10">
          <CatalogueEmpty label={category.name.toLowerCase()} />
        </div>
      </div>
    </>
  );
}
