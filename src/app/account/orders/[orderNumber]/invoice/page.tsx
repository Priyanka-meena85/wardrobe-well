import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PrintButton } from "@/components/orders/print-button";
import { fmtDate } from "@/components/orders/status";
import { Skeleton } from "@/components/ui/skeleton";
import { formatINR } from "@/lib/money";
import { requireUser } from "@/modules/auth/dal";
import { getInvoiceForUser } from "@/modules/orders/order-views";

export const metadata: Metadata = { title: "Tax invoice", robots: { index: false } };

async function Invoice({
  params,
}: Pick<PageProps<"/account/orders/[orderNumber]/invoice">, "params">) {
  const { orderNumber } = await params;
  const user = await requireUser(`/account/orders/${orderNumber}/invoice`);
  const inv = await getInvoiceForUser(user.id, orderNumber);
  const tax = (l: (typeof inv.lines)[number]) =>
    (l.cgst ?? 0) + (l.sgst ?? 0) + (l.igst ?? 0);
  return (
    <div className="bg-surface border-line mx-auto max-w-3xl rounded-lg border p-8 print:border-0 print:p-0">
      <div className="mb-6 flex items-center justify-between print:hidden">
        <Link
          href={`/account/orders/${orderNumber}`}
          className="text-wine text-sm underline"
        >
          ← Back to order
        </Link>
        <PrintButton />
      </div>
      <header className="flex flex-wrap justify-between gap-6">
        <div>
          <h1 className="font-display text-wine text-3xl">Tax invoice</h1>
          <p className="text-ink-muted mt-1 text-sm">
            {inv.invoiceNumber} · {fmtDate(inv.issuedAt)}
          </p>
        </div>
        <div className="text-right text-sm">
          <p className="font-medium">{inv.seller?.name}</p>
          {inv.seller?.address ? (
            <p className="text-ink-muted max-w-xs">{inv.seller.address}</p>
          ) : null}
          {inv.seller?.gstin ? (
            <p className="text-ink-muted">GSTIN {inv.seller.gstin}</p>
          ) : null}
        </div>
      </header>
      <section className="mt-6 text-sm">
        <p className="text-ink-muted">Billed to</p>
        <p>
          {inv.billTo?.name}, {inv.billTo?.line1}
          {inv.billTo?.line2 ? `, ${inv.billTo.line2}` : ""}, {inv.billTo?.city},{" "}
          {inv.billTo?.state} {inv.billTo?.pincode}
        </p>
      </section>
      <table className="mt-6 w-full text-sm">
        <thead>
          <tr className="border-line border-b text-left">
            <th className="py-2">Item</th>
            <th className="py-2 text-right">Qty</th>
            <th className="py-2 text-right">Taxable</th>
            <th className="py-2 text-right">{inv.intraState ? "CGST + SGST" : "IGST"}</th>
            <th className="py-2 text-right">Total</th>
          </tr>
        </thead>
        <tbody>
          {inv.lines.map((l, i) => (
            <tr key={i} className="border-line border-b align-top">
              <td className="py-2">
                {l.name}
                <span className="text-ink-muted block text-xs">
                  {l.sku} · GST {(l.taxRateBps ?? 0) / 100}%
                </span>
              </td>
              <td className="py-2 text-right">{l.quantity}</td>
              <td className="py-2 text-right">{formatINR(l.taxableValue ?? 0)}</td>
              <td className="py-2 text-right">{formatINR(tax(l))}</td>
              <td className="py-2 text-right">{formatINR(l.total ?? 0)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <dl className="mt-4 ml-auto max-w-xs space-y-1 text-sm">
        {inv.shipping ? <Line label="Shipping" value={formatINR(inv.shipping)} /> : null}
        {inv.codFee ? (
          <Line label="Cash on delivery fee" value={formatINR(inv.codFee)} />
        ) : null}
        <div className="border-line flex justify-between border-t pt-2 text-base font-semibold">
          <dt>Total</dt>
          <dd>{formatINR(inv.total ?? 0)}</dd>
        </div>
      </dl>
      <p className="text-ink-muted mt-8 text-xs">
        All prices include GST. This is a computer-generated invoice.
      </p>
    </div>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <dt className="text-ink-muted">{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

export default function Page(props: PageProps<"/account/orders/[orderNumber]/invoice">) {
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full" />}>
      <Invoice params={props.params} />
    </Suspense>
  );
}
