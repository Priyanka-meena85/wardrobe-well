import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminOrderActions, ReturnActions } from "@/components/admin/order-actions";
import {
  OrderStatusBadge,
  RETURN_REASON_LABEL,
  fmtDate,
  paymentStatusLabel,
} from "@/components/orders/status";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatINR } from "@/lib/money";
import { requireStaff } from "@/modules/auth/dal";
import { getOrderDetailForStaff } from "@/modules/orders/order-views";
import { listRefunds } from "@/modules/orders/refund.service";

export const metadata: Metadata = { title: "Order" };

async function Detail({
  params,
}: Pick<PageProps<"/admin/orders/[orderNumber]">, "params">) {
  const { orderNumber } = await params;
  const staff = await requireStaff("orders.read", `/admin/orders/${orderNumber}`);
  const { order, shipments, returns, invoiceNumber } =
    await getOrderDetailForStaff(orderNumber);
  const refunds = await listRefunds(order.id);
  const total = order.pricing?.total ?? 0;
  const paid = ["PAID", "PARTIALLY_REFUNDED", "COD_COLLECTED"].includes(
    order.paymentStatus,
  );
  const canWrite =
    staff.permissions.includes("*") || staff.permissions.includes("orders.write");

  return (
    <div className="space-y-8">
      <div>
        <Link href="/admin/orders" className="text-wine text-sm underline">
          ← All orders
        </Link>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <h1 className="font-display text-wine text-4xl">{order.orderNumber}</h1>
          <OrderStatusBadge status={order.status} />
          <Badge>{paymentStatusLabel(order.paymentStatus)}</Badge>
        </div>
        <p className="text-ink-muted mt-1 text-sm">
          {fmtDate(order.createdAt, true)} · {order.paymentMethod} · {formatINR(total)}
          {order.amountRefunded > 0
            ? ` · refunded ${formatINR(order.amountRefunded)}`
            : ""}
          {invoiceNumber ? ` · invoice ${invoiceNumber}` : ""}
        </p>
      </div>

      {canWrite ? (
        <AdminOrderActions
          orderNumber={order.orderNumber}
          status={order.status}
          canCancel={order.canCancel}
          refundable={Math.max(0, total - order.amountRefunded)}
          paid={paid}
          shipments={shipments.map((s) => ({ id: s.id, status: s.status ?? "" }))}
          refunds={refunds.map((r) => ({
            id: String(r._id),
            status: r.status ?? "",
            amount: r.amount,
          }))}
        />
      ) : null}

      <div className="grid gap-8 lg:grid-cols-2">
        <section>
          <h2 className="font-heading mb-3 text-xl">Items</h2>
          <ul className="divide-line border-line bg-surface divide-y rounded-lg border text-sm">
            {order.items.map((i) => (
              <li key={i.id} className="flex justify-between gap-4 p-4">
                <span>
                  {i.name}
                  <span className="text-ink-muted block">
                    {i.sku} · {i.size} · {i.color} · Qty {i.quantity}
                    {i.returnedQuantity ? ` (${i.returnedQuantity} returned)` : ""}
                  </span>
                </span>
                <span>{formatINR(i.net)}</span>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h2 className="font-heading mb-3 text-xl">Deliver to</h2>
          <p className="border-line bg-surface rounded-lg border p-4 text-sm">
            <strong>{order.shippingAddress.name}</strong> · {order.shippingAddress.phone}
            <br />
            {order.shippingAddress.line1}
            {order.shippingAddress.line2 ? `, ${order.shippingAddress.line2}` : ""}
            <br />
            {order.shippingAddress.city}, {order.shippingAddress.state}{" "}
            {order.shippingAddress.pincode}
          </p>
          {shipments.map((s) => (
            <p
              key={s.id}
              className="border-line bg-surface mt-3 rounded-lg border p-4 text-sm"
            >
              {s.carrier} · AWB {s.awb} ·{" "}
              <strong>{(s.status ?? "").replaceAll("_", " ").toLowerCase()}</strong>
            </p>
          ))}
        </section>
      </div>

      {returns.length > 0 ? (
        <section>
          <h2 className="font-heading mb-3 text-xl">Returns</h2>
          <ul className="space-y-3">
            {returns.map((r) => (
              <li
                key={r.id}
                className="border-line bg-surface rounded-lg border p-4 text-sm"
              >
                <div className="flex items-center justify-between">
                  <span>
                    {r.items
                      .map(
                        (i) =>
                          `${i.quantity} × ${RETURN_REASON_LABEL[i.reason] ?? i.reason}`,
                      )
                      .join(", ")}
                  </span>
                  <Badge>{(r.status ?? "").toLowerCase()}</Badge>
                </div>
                {canWrite ? <ReturnActions id={r.id} status={r.status ?? ""} /> : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section>
        <h2 className="font-heading mb-3 text-xl">History</h2>
        <ol className="border-line space-y-2 border-l pl-5 text-sm">
          {order.timeline.map((t, idx) => (
            <li key={idx}>
              <strong>{t.status.replaceAll("_", " ").toLowerCase()}</strong>{" "}
              <span className="text-ink-muted">
                {fmtDate(t.at, true)}
                {t.note ? ` · ${t.note}` : ""}
              </span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

export default function Page(props: PageProps<"/admin/orders/[orderNumber]">) {
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full" />}>
      <Detail params={props.params} />
    </Suspense>
  );
}
