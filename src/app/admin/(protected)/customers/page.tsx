import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { fmtDate } from "@/components/orders/status";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { listCustomers } from "@/modules/admin/access.service";
import { requireStaff } from "@/modules/auth/dal";

export const metadata: Metadata = { title: "Customers" };

async function List({
  searchParams,
}: Pick<PageProps<"/admin/customers">, "searchParams">) {
  await requireStaff("customers.read", "/admin/customers");
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : undefined;
  const tag = typeof sp.tag === "string" ? sp.tag : undefined;
  const page = Math.max(1, Number(typeof sp.page === "string" ? sp.page : 1) || 1);
  const { items, total, pageSize } = await listCustomers({ q, page, tag });
  return (
    <div className="space-y-6">
      <form role="search" className="flex flex-wrap gap-3">
        <input
          name="q"
          defaultValue={q}
          placeholder="Name or email"
          aria-label="Search customers"
          className="border-line bg-surface h-11 rounded-md border px-3 text-sm"
        />
        <button className="bg-wine text-ivory h-11 rounded-md px-5 text-sm">
          Search
        </button>
        <span className="text-ink-muted self-center text-sm">{total} customer(s)</span>
        {tag ? (
          <Link
            href={`/admin/customers${q ? `?q=${encodeURIComponent(q)}` : ""}`}
            className="border-wine text-wine self-center rounded-full border px-3 py-1 text-xs"
          >
            Tag: {tag} ×
          </Link>
        ) : null}
      </form>
      <ul className="divide-line border-line bg-surface divide-y rounded-lg border">
        {items.map((c) => (
          <li key={c.id}>
            <Link
              href={`/admin/customers/${c.id}`}
              className="hover:bg-ivory-dark flex flex-wrap items-center justify-between gap-3 p-4"
            >
              <div>
                <p className="font-medium">{c.name}</p>
                <p className="text-ink-muted text-sm">
                  {c.email} · joined {fmtDate(c.createdAt)}
                </p>
                {c.tags.length > 0 ? (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {c.tags.map((t) => (
                      <span
                        key={t}
                        className="border-line text-ink-muted rounded-full border px-2 py-0.5 text-[11px]"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>
              {c.status !== "ACTIVE" ? (
                <Badge tone="danger">{c.status.toLowerCase()}</Badge>
              ) : null}
            </Link>
          </li>
        ))}
        {items.length === 0 ? (
          <li className="text-ink-muted p-8 text-center">No customers found.</li>
        ) : null}
      </ul>
      {total > page * pageSize ? (
        <Link
          className="text-wine underline"
          href={`/admin/customers?${new URLSearchParams({ ...(q ? { q } : {}), ...(tag ? { tag } : {}), page: String(page + 1) })}`}
        >
          Next page
        </Link>
      ) : null}
    </div>
  );
}

export default function Page(props: PageProps<"/admin/customers">) {
  return (
    <>
      <h1 className="font-display text-wine mb-6 text-4xl">Customers</h1>
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <List searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}
