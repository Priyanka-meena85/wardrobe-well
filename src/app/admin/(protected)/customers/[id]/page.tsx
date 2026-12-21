import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BlockCustomer } from "@/components/admin/block-customer";
import { CustomerCrmPanel } from "@/components/admin/customer-crm-panel";
import { OrderStatusBadge, fmtDate } from "@/components/orders/status";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatINR } from "@/lib/money";
import { getCustomer } from "@/modules/admin/access.service";
import { requireStaff } from "@/modules/auth/dal";

export const metadata: Metadata = { title: "Customer" };

async function Detail({ params }: Pick<PageProps<"/admin/customers/[id]">, "params">) {
  const { id } = await params;
  const staff = await requireStaff("customers.read", `/admin/customers/${id}`);
  const c = await getCustomer(id);
  const canWrite =
    staff.permissions.includes("*") || staff.permissions.includes("customers.write");
  return (
    <div className="space-y-8">
      <Link href="/admin/customers" className="text-wine text-sm underline">
        ← All customers
      </Link>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-display text-wine text-4xl">{c.name}</h1>
        {c.status !== "ACTIVE" ? (
          <Badge tone="danger">{c.status.toLowerCase()}</Badge>
        ) : null}
      </div>
      <p className="text-ink-muted text-sm">
        {c.email}
        {c.phone ? ` · ${c.phone}` : ""} · joined {fmtDate(c.createdAt)}
        {c.lastLoginAt ? ` · last sign-in ${fmtDate(c.lastLoginAt)}` : ""}
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="border-line bg-surface rounded-lg border p-5">
          <p className="text-ink-muted text-sm">Orders</p>
          <p className="font-display text-wine text-3xl">{c.orderCount}</p>
        </div>
        <div className="border-line bg-surface rounded-lg border p-5">
          <p className="text-ink-muted text-sm">Spent (net of refunds)</p>
          <p className="font-display text-wine text-3xl">{formatINR(c.totalSpent)}</p>
        </div>
      </div>
      {canWrite ? (
        <BlockCustomer
          id={c.id}
          blocked={c.status === "BLOCKED"}
          reason={c.blockedReason ?? undefined}
        />
      ) : null}
      {canWrite ? (
        <CustomerCrmPanel id={c.id} tags={c.tags} loyaltyPoints={c.loyaltyPoints} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="border-line bg-surface rounded-lg border p-5">
            <p className="text-ink-muted text-sm">Segment tags</p>
            <p className="mt-1 text-sm">{c.tags.join(", ") || "None"}</p>
          </div>
          <div className="border-line bg-surface rounded-lg border p-5">
            <p className="text-ink-muted text-sm">Reward points</p>
            <p className="font-display text-wine text-3xl">{c.loyaltyPoints}</p>
          </div>
        </div>
      )}
      <section>
        <h2 className="font-heading mb-3 text-xl">Recent orders</h2>
        <ul className="divide-line border-line bg-surface divide-y rounded-lg border">
          {c.recentOrders.map((o) => (
            <li key={o.orderNumber}>
              <Link
                href={`/admin/orders/${o.orderNumber}`}
                className="hover:bg-ivory-dark flex items-center justify-between gap-3 p-4 text-sm"
              >
                <span className="font-mono">{o.orderNumber}</span>
                <span className="text-ink-muted">{fmtDate(o.createdAt)}</span>
                <span>{formatINR(o.total)}</span>
                <OrderStatusBadge status={o.status} />
              </Link>
            </li>
          ))}
          {c.recentOrders.length === 0 ? (
            <li className="text-ink-muted p-6 text-center">No orders yet.</li>
          ) : null}
        </ul>
      </section>
    </div>
  );
}

export default function Page(props: PageProps<"/admin/customers/[id]">) {
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full" />}>
      <Detail params={props.params} />
    </Suspense>
  );
}
