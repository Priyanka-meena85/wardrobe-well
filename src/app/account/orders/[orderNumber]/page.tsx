import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  CancelOrderButton,
  CodVerify,
  PayNowButton,
  ReturnForm,
} from "@/components/orders/order-actions";
import {
  OrderStatusBadge,
  RETURN_REASON_LABEL,
  fmtDate,
  paymentStatusLabel,
} from "@/components/orders/status";
import { Badge } from "@/components/ui/badge";
import { CloudImage } from "@/components/ui/cloud-image";
import { Skeleton } from "@/components/ui/skeleton";
import { formatINR } from "@/lib/money";
import { requireUser } from "@/modules/auth/dal";
import { getOrderDetailForUser } from "@/modules/orders/order-views";

export const metadata: Metadata = { title: "Order", robots: { index: false } };

async function Detail({
  params,
  searchParams,
}: Pick<PageProps<"/account/orders/[orderNumber]">, "params" | "searchParams">) {
  const { orderNumber } = await params;
  const sp = await searchParams;
  const user = await requireUser(`/account/orders/${orderNumber}`);
  const { order, shipments, returns, invoiceNumber } = await getOrderDetailForUser(
    user.id,
    orderNumber,
  );
  const p = order.pricing;

  const inReturn = new Map<string, number>();
  for (const r of returns.filter((x) => x.status !== "REJECTED"))
    for (const i of r.items)
      inReturn.set(i.itemId, (inReturn.get(i.itemId) ?? 0) + i.quantity);
  const returnable = order.returnableUntil
    ? order.items
        .map((i) => ({
          id: i.id,
          name: i.name,
          size: i.size,
          color: i.color,
          max: i.quantity - i.returnedQuantity - (inReturn.get(i.id) ?? 0),
        }))
        .filter((i) => i.max > 0)
    : [];

  return (
    <div className="space-y-10">
      <div>
        <Link href="/account/orders" className="text-wine text-sm underline">
          ← All orders
        </Link>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <h1 className="font-display text-wine text-4xl">Order {order.orderNumber}</h1>
          <OrderStatusBadge status={order.status} />
        </div>
        <p className="text-ink-muted mt-1 text-sm">
          Placed {fmtDate(order.createdAt, true)} ·{" "}
          {paymentStatusLabel(order.paymentStatus)}
        </p>
      </div>

      {sp.placed && (order.status === "CONFIRMED" || order.status === "PROCESSING") ? (
        <p role="status" className="bg-wine-50 rounded-lg p-4">
          Thank you. Your order is confirmed and we are getting it ready.
        </p>
      ) : null}
      {order.status === "PENDING_PAYMENT" ? (
        <div className="border-line bg-surface rounded-lg border p-5">
          <p className="mb-3 text-sm">
            {sp.unpaid ? "Your payment was not completed. " : ""}
            Your items are held until{" "}
            {order.expiresAt ? fmtDate(order.expiresAt, true) : "the payment window ends"}
            .
          </p>
          <PayNowButton orderNumber={order.orderNumber} />
        </div>
      ) : null}
      {order.status === "PENDING_VERIFICATION" ? (
        <CodVerify orderNumber={order.orderNumber} />
      ) : null}

      <div className="grid gap-10 lg:grid-cols-[1fr_22rem]">
        <section aria-labelledby="o-items">
          <h2 id="o-items" className="font-heading mb-4 text-xl">
            Items
          </h2>
          <ul className="divide-line divide-y">
            {order.items.map((i) => (
              <li key={i.id} className="flex gap-4 py-4">
                <div className="bg-ivory-dark relative h-24 w-20 shrink-0 overflow-hidden rounded-md">
                  {i.imagePublicId ? (
                    <CloudImage
                      src={i.imagePublicId}
                      alt={i.name}
                      fill
                      sizes="80px"
                      className="object-cover"
                    />
                  ) : null}
                </div>
                <div className="flex-1 text-sm">
                  <p className="font-medium">{i.name}</p>
                  <p className="text-ink-muted">
                    {i.size} · {i.color} · Qty {i.quantity}
                  </p>
                  {i.returnedQuantity > 0 ? (
                    <Badge className="mt-2">{i.returnedQuantity} returned</Badge>
                  ) : null}
                </div>
                <p className="text-sm font-medium">{formatINR(i.net)}</p>
              </li>
            ))}
          </ul>

          {shipments.map((s) => (
            <div key={s.id} className="border-line bg-surface mt-6 rounded-lg border p-5">
              <h3 className="font-heading text-lg">Shipment</h3>
              <p className="text-ink-muted mt-1 text-sm">
                {s.carrier} · AWB {s.awb}
                {s.trackingUrl ? (
                  <>
                    {" "}
                    ·{" "}
                    <a
                      href={s.trackingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-wine underline"
                    >
                      Track with courier
                    </a>
                  </>
                ) : null}
              </p>
              <ol className="border-line mt-4 space-y-3 border-l pl-5 text-sm">
                {[...s.events].reverse().map((e, idx) => (
                  <li key={idx}>
                    <p className="font-medium">
                      {(e.status ?? "").replaceAll("_", " ").toLowerCase()}
                    </p>
                    <p className="text-ink-muted">
                      {fmtDate(e.at, true)}
                      {e.location ? ` · ${e.location}` : ""}
                      {e.note ? ` · ${e.note}` : ""}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          ))}

          {returns.length > 0 ? (
            <div className="mt-6">
              <h3 className="font-heading mb-3 text-lg">Returns</h3>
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
                      <Badge
                        tone={
                          r.status === "REFUNDED"
                            ? "success"
                            : r.status === "REJECTED"
                              ? "danger"
                              : "warning"
                        }
                      >
                        {r.status.toLowerCase()}
                      </Badge>
                    </div>
                    {r.refundAmount ? (
                      <p className="text-ink-muted mt-1">
                        Refund: {formatINR(r.refundAmount)}
                      </p>
                    ) : null}
                    {r.staffNote ? (
                      <p className="text-ink-muted mt-1">Note from us: {r.staffNote}</p>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="mt-8 flex flex-wrap items-start gap-3">
            {order.canCancel && order.status !== "PENDING_PAYMENT" ? (
              <CancelOrderButton orderNumber={order.orderNumber} />
            ) : null}
            {order.status === "PENDING_PAYMENT" ? (
              <CancelOrderButton orderNumber={order.orderNumber} />
            ) : null}
            {returnable.length > 0 ? (
              <ReturnForm orderNumber={order.orderNumber} items={returnable} />
            ) : null}
            {invoiceNumber ? (
              <Link
                href={`/account/orders/${order.orderNumber}/invoice`}
                className="text-wine self-center text-sm underline"
              >
                View invoice {invoiceNumber}
              </Link>
            ) : null}
          </div>
          {order.status === "DELIVERED" && order.returnableUntil ? (
            <p className="text-ink-muted mt-3 text-sm">
              Returns accepted until {fmtDate(order.returnableUntil)}.
            </p>
          ) : null}
          {order.status === "CANCELLED" ? (
            <p className="text-ink-muted mt-3 text-sm">
              Cancelled{order.cancelReason ? `: ${order.cancelReason}` : ""}.
              {order.amountRefunded > 0
                ? ` ${formatINR(order.amountRefunded)} refunded to your original payment method.`
                : ""}
            </p>
          ) : null}
        </section>

        <aside className="space-y-6">
          <div className="bg-surface border-line rounded-lg border p-5 text-sm">
            <h2 className="font-heading mb-3 text-lg">Delivery address</h2>
            <p>
              <strong>{order.shippingAddress.name}</strong>
              <br />
              {order.shippingAddress.line1}
              {order.shippingAddress.line2 ? `, ${order.shippingAddress.line2}` : ""}
              <br />
              {order.shippingAddress.city}, {order.shippingAddress.state}{" "}
              {order.shippingAddress.pincode}
              <br />
              {order.shippingAddress.phone}
            </p>
          </div>
          <div className="bg-surface border-line rounded-lg border p-5 text-sm">
            <h2 className="font-heading mb-3 text-lg">Payment</h2>
            <dl className="space-y-2">
              <Row label="Subtotal" value={formatINR(p?.mrpTotal ?? 0)} />
              {p && p.mrpTotal! > p.subtotal! ? (
                <Row
                  label="Discount"
                  value={`− ${formatINR(p.mrpTotal! - p.subtotal!)}`}
                />
              ) : null}
              {p?.couponDiscount ? (
                <Row
                  label={`Coupon ${order.couponCode ?? ""}`}
                  value={`− ${formatINR(p.couponDiscount)}`}
                />
              ) : null}
              <Row
                label="Shipping"
                value={p?.shipping ? formatINR(p.shipping) : "Free"}
              />
              {p?.codFee ? (
                <Row label="Cash on delivery fee" value={formatINR(p.codFee)} />
              ) : null}
              <div className="border-line flex justify-between border-t pt-2 text-base font-semibold">
                <dt>Total</dt>
                <dd>{formatINR(p?.total ?? 0)}</dd>
              </div>
            </dl>
          </div>
          <div className="bg-surface border-line rounded-lg border p-5 text-sm">
            <h2 className="font-heading mb-3 text-lg">Progress</h2>
            <ol className="border-line space-y-3 border-l pl-5">
              {order.timeline
                .filter((t) => t.status !== "PAYMENT_MISMATCH")
                .map((t, idx) => (
                  <li key={idx}>
                    <p className="font-medium">
                      {t.status.replaceAll("_", " ").toLowerCase()}
                    </p>
                    <p className="text-ink-muted">{fmtDate(t.at, true)}</p>
                  </li>
                ))}
            </ol>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <dt className="text-ink-muted">{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

export default function Page(props: PageProps<"/account/orders/[orderNumber]">) {
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full" />}>
      <Detail params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}
