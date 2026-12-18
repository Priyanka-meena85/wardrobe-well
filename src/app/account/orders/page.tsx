import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { OrderStatusBadge, fmtDate } from "@/components/orders/status";
import { ButtonLink } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatINR } from "@/lib/money";
import { requireUser } from "@/modules/auth/dal";
import { listOrdersForUser } from "@/modules/orders/order-views";

export const metadata: Metadata = { title: "My orders", robots: { index: false } };

async function List() {
  const user = await requireUser("/account/orders");
  const { orders } = await listOrdersForUser(user.id);
  if (orders.length === 0) {
    return (
      <div className="border-line bg-surface rounded-lg border p-10 text-center">
        <p className="text-ink-muted">You have not placed an order yet.</p>
        <ButtonLink href="/" className="mt-6">
          Start shopping
        </ButtonLink>
      </div>
    );
  }
  return (
    <ul className="space-y-4">
      {orders.map((o) => (
        <li key={o.id}>
          <Link
            href={`/account/orders/${o.orderNumber}`}
            className="border-line bg-surface hover:border-wine/50 flex flex-wrap items-center justify-between gap-4 rounded-lg border p-5 transition-colors"
          >
            <div>
              <p className="font-mono font-medium">{o.orderNumber}</p>
              <p className="text-ink-muted mt-1 text-sm">
                {fmtDate(o.createdAt)} · {o.items.reduce((n, i) => n + i.quantity, 0)}{" "}
                item(s) · {o.items[0]?.name}
                {o.items.length > 1 ? ` + ${o.items.length - 1} more` : ""}
              </p>
            </div>
            <div className="text-right">
              <p className="font-medium">{formatINR(o.pricing?.total ?? 0)}</p>
              <div className="mt-1">
                <OrderStatusBadge status={o.status} />
              </div>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function Page() {
  return (
    <>
      <h1 className="font-display text-wine mb-6 text-4xl">My orders</h1>
      <Suspense fallback={<Skeleton className="h-48 w-full" />}>
        <List />
      </Suspense>
    </>
  );
}
