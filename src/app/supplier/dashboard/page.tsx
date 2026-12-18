import { Suspense } from "react";
import { DispatchForm, StockUpload } from "@/components/admin/supplier-portal";
import { fmtDate } from "@/components/orders/status";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  listSupplierOrders,
  supplierIdForUser,
} from "@/modules/admin/supplier-portal.service";
import { requireSupplier } from "@/modules/auth/dal";
import { listSupplierStock } from "@/modules/inventory/inventory-admin.service";

async function Portal() {
  const me = await requireSupplier("/supplier/dashboard");
  const supplierId = await supplierIdForUser(me.id);
  const [{ supplierName, orders }, stock] = await Promise.all([
    listSupplierOrders(supplierId),
    listSupplierStock(supplierId),
  ]);
  const totalUnits = stock.reduce((n, s) => n + s.quantity, 0);
  const openPos = orders.filter((o) => o.status === "SENT").length;
  const dispatchedPos = orders.filter((o) => !!o.dispatch).length;
  return (
    <div className="space-y-12">
      <div>
        <h1 className="font-display text-wine text-4xl">Supplier portal</h1>
        <p className="text-ink-muted mt-1">{supplierName}</p>
      </div>

      <section aria-label="Supplier summary" className="grid gap-4 sm:grid-cols-4">
        <div className="border-line bg-surface rounded-lg border p-4">
          <p className="text-ink-muted text-xs">Assigned SKUs</p>
          <p className="font-display text-wine mt-1 text-2xl">{stock.length}</p>
        </div>
        <div className="border-line bg-surface rounded-lg border p-4">
          <p className="text-ink-muted text-xs">Total reported stock</p>
          <p className="font-display text-wine mt-1 text-2xl">{totalUnits}</p>
        </div>
        <div className="border-line bg-surface rounded-lg border p-4">
          <p className="text-ink-muted text-xs">Open purchase orders</p>
          <p className="font-display text-wine mt-1 text-2xl">{openPos}</p>
        </div>
        <div className="border-line bg-surface rounded-lg border p-4">
          <p className="text-ink-muted text-xs">Dispatched POs</p>
          <p className="font-display text-wine mt-1 text-2xl">{dispatchedPos}</p>
        </div>
      </section>

      <section aria-labelledby="po">
        <h2 id="po" className="font-heading mb-4 text-xl">
          Purchase orders
        </h2>
        <ul className="space-y-4">
          {orders.map((o) => (
            <li
              key={o.id}
              className="border-line bg-surface space-y-3 rounded-lg border p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-mono font-medium">{o.poNumber}</p>
                <Badge>{o.status.replaceAll("_", " ").toLowerCase()}</Badge>
              </div>
              <p className="text-ink-muted text-sm">
                Deliver to {o.deliverTo}
                {o.sentAt ? ` · sent ${fmtDate(o.sentAt)}` : ""}
              </p>
              {o.notes ? <p className="text-sm">{o.notes}</p> : null}
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-ink-muted text-left">
                    <th className="py-1">SKU</th>
                    <th className="py-1 text-right">Ordered</th>
                    <th className="py-1 text-right">Received</th>
                  </tr>
                </thead>
                <tbody>
                  {o.lines.map((l) => (
                    <tr key={l.sku} className="border-line border-t">
                      <td className="py-1 font-mono">{l.sku}</td>
                      <td className="py-1 text-right">{l.quantity}</td>
                      <td className="py-1 text-right">{l.received}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <DispatchForm order={o} />
            </li>
          ))}
          {orders.length === 0 ? (
            <li className="text-ink-muted">No purchase orders yet.</li>
          ) : null}
        </ul>
      </section>

      <section aria-labelledby="stock" className="grid gap-8 lg:grid-cols-2">
        <div>
          <h2 id="stock" className="font-heading mb-4 text-xl">
            Your stock
          </h2>
          <ul className="divide-line border-line bg-surface divide-y rounded-lg border text-sm">
            {stock.map((s) => (
              <li key={s.sku} className="flex justify-between p-3">
                <span>
                  <span className="font-mono">{s.sku}</span>{" "}
                  <span className="text-ink-muted">
                    {s.size} · {s.color}
                  </span>
                </span>
                <span>{s.quantity}</span>
              </li>
            ))}
            {stock.length === 0 ? (
              <li className="text-ink-muted p-6 text-center">
                No SKUs assigned to you yet.
              </li>
            ) : null}
          </ul>
        </div>
        <StockUpload />
      </section>
    </div>
  );
}

export default function SupplierDashboard() {
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full" />}>
      <Portal />
    </Suspense>
  );
}
