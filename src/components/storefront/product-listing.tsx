import { connection } from "next/server";
import { FilterDrawer } from "@/components/shop/filter-drawer";
import { ProductFilters } from "@/components/shop/product-filters";
import { Pagination } from "@/components/ui/pagination";
import { getFacets, listProducts } from "@/modules/catalogue/catalogue.service";
import { listQuerySchema } from "@/modules/catalogue/schemas";
import { CatalogueEmpty } from "./catalogue-empty";
import { ProductListingResults } from "./product-listing-results";
import { SearchTracker } from "./search-tracker";

type SP = Record<string, string | string[] | undefined>;

/**
 * Server-rendered, filterable product listing. Reads the query string and the
 * database at request time, so callers wrap it in <Suspense>.
 */
export async function ProductListing({
  searchParams,
  fixed = {},
  basePath,
  emptyLabel,
}: {
  searchParams: Promise<SP>;
  /** Scope that the URL cannot change, e.g. { category: "kurtis-tunics" }. */
  fixed?: { category?: string; collection?: string };
  basePath: string;
  emptyLabel?: string;
}) {
  await connection();
  const sp = await searchParams;
  const flat = Object.fromEntries(
    Object.entries(sp).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]),
  );
  const parsed = listQuerySchema.safeParse({ ...flat, ...fixed });
  const query = parsed.success ? parsed.data : listQuerySchema.parse({ ...fixed });

  const [result, facets] = await Promise.all([listProducts(query), getFacets()]);

  const hrefFor = (page: number) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(flat)) if (v && k !== "page") p.set(k, v);
    if (page > 1) p.set("page", String(page));
    return `${basePath}${p.size ? `?${p}` : ""}`;
  };

  const hasFilters = [
    "size",
    "color",
    "fabric",
    "occasion",
    "madeToOrder",
    "onSale",
    "minPrice",
    "maxPrice",
    "q",
  ].some((k) => flat[k]);

  return (
    <div className="lg:grid lg:grid-cols-[16rem_1fr] lg:gap-10">
      {query.q ? <SearchTracker term={query.q} /> : null}
      <aside className="hidden lg:block" aria-label="Filters">
        <ProductFilters facets={facets} idPrefix="side" />
      </aside>
      <div>
        <div className="mb-6 flex items-center justify-between gap-4">
          <p className="text-ink-muted text-sm" role="status">
            {result.total} {result.total === 1 ? "piece" : "pieces"}
            {query.q ? ` for “${query.q}”` : ""}
          </p>
          <div className="lg:hidden">
            <FilterDrawer>
              <ProductFilters facets={facets} idPrefix="drawer" />
            </FilterDrawer>
          </div>
        </div>
        {result.items.length > 0 ? (
          <>
            <ProductListingResults products={result.items} />
            <Pagination
              page={result.page}
              totalPages={result.totalPages}
              hrefFor={hrefFor}
            />
          </>
        ) : hasFilters ? (
          <p className="border-line bg-surface text-ink-muted rounded-lg border border-dashed px-6 py-16 text-center">
            Nothing matches these filters. Try removing one.
          </p>
        ) : (
          <CatalogueEmpty label={emptyLabel} />
        )}
      </div>
    </div>
  );
}
