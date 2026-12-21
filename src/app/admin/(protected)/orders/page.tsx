import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { OrderStatusBadge, fmtDate } from "@/components/orders/status";
import { Skeleton } from "@/components/ui/skeleton";
import { formatINR } from "@/lib/money";
import { requireStaff } from "@/modules/auth/dal";
import { ORDER_STATUSES } from "@/modules/orders/constants";
import { listOrdersForStaff } from "@/modules/orders/order-views";

export const metadata: Metadata = { title: "Orders" };

async function List({ searchParams }: Pick<PageProps<"/admin/orders">, "searchParams">) {
  await requireStaff("orders.read", "/admin/orders");
  const sp = await searchParams;
  const status = typeof sp.status === "string" ? sp.status : undefined;
  const q = typeof sp.q === "string" ? sp.q : undefined;
  const page = Math.max(1, Number(typeof sp.page === "string" ? sp.page : 1) || 1);
  const { orders, total } = await listOrdersForStaff({ status, q, page });
  return (
    <div className="space-y-6">
      <form className="flex flex-wrap items-center gap-3" role="search">
        <input
          name="q"
          defaultValue={q}
          placeholder="Order number"
          aria-label="Search by order number"
          className="border-line bg-surface h-11 rounded-md border px-3 text-sm"
        />
        <select
          name="status"
          defaultValue={status ?? ""}
          aria-label="Filter by status"
          className="border-line bg-surface h-11 rounded-md border px-3 text-sm"
        >
          <option value="">All statuses</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s.replaceAll("_", " ").toLowerCase()}
            </option>
          ))}
        </select>
        <button className="bg-wine text-ivory h-11 rounded-md px-5 text-sm">
          Filter
        </button>
        <span className="text-ink-muted text-sm">{total} order(s)</span>
      </form>
      <ul className="divide-line border-line bg-surface divide-y rounded-lg border">
        {orders.map((o) => (
          <li key={o.id}>
            <Link
              href={`/admin/orders/${o.orderNumber}`}
              className="hover:bg-ivory-dark flex flex-wrap items-center justify-between gap-4 p-4"
            >
              <div>
                <p className="font-mono font-medium">{o.orderNumber}</p>
                <p className="text-ink-muted text-sm">
                  {fmtDate(o.createdAt, true)} · {o.shippingAddress.name} ·{" "}
                  {o.shippingAddress.city} · {o.paymentMethod}
                </p>
              </div>
              <div className="flex items-center gap-4">
                <span className="font-medium">{formatINR(o.pricing?.total ?? 0)}</span>
                <OrderStatusBadge status={o.status} />
              </div>
            </Link>
          </li>
        ))}
        {orders.length === 0 ? (
          <li className="text-ink-muted p-8 text-center">No orders found.</li>
        ) : null}
      </ul>
      {total > page * 25 ? (
        <Link
          className="text-wine underline"
          href={`/admin/orders?${new URLSearchParams({ ...(status ? { status } : {}), ...(q ? { q } : {}), page: String(page + 1) })}`}
        >
          Next page
        </Link>
      ) : null}
    </div>
  );
}

export default function Page(props: PageProps<"/admin/orders">) {
  return (
    <>
      <h1 className="font-display text-wine mb-6 text-4xl">Orders</h1>
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <List searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}
