import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdjustStockForm } from "@/components/admin/inventory/adjust-stock-form";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { connectToDatabase } from "@/lib/db/mongoose";
import { ProductVariantModel, WarehouseModel } from "@/models";
import { requireStaff } from "@/modules/auth/dal";
import { hasPermission } from "@/modules/auth/permissions";
import { listStock } from "@/modules/inventory/inventory-admin.service";
import { stockListQuerySchema } from "@/modules/inventory/schemas";

export const metadata: Metadata = { title: "Inventory" };

async function Stock({
  searchParams,
}: {
  searchParams: PageProps<"/admin/inventory">["searchParams"];
}) {
  const user = await requireStaff("inventory.read", "/admin/inventory");
  const sp = await searchParams;
  const q = stockListQuerySchema.parse({
    sku: typeof sp.sku === "string" ? sp.sku : undefined,
    lowOnly: sp.low === "1" ? "true" : undefined,
    page: typeof sp.page === "string" ? sp.page : undefined,
  });
  await connectToDatabase();
  const [data, warehouses, variants] = await Promise.all([
    listStock(q),
    WarehouseModel.find({ status: "ACTIVE" }).sort({ name: 1 }).lean(),
    ProductVariantModel.find({}, { sku: 1, size: 1, color: 1 })
      .sort({ sku: 1 })
      .limit(500)
      .lean(),
  ]);
  const canWrite = hasPermission(user.permissions, "inventory.write");

  return (
    <div className="space-y-6">
      {canWrite ? (
        <AdjustStockForm
          warehouses={warehouses.map((w) => ({ id: String(w._id), label: w.name }))}
          variants={variants.map((v) => ({
            id: String(v._id),
            label: `${v.sku} · ${v.color} ${v.size}`,
          }))}
        />
      ) : null}

      <form className="flex flex-wrap items-center gap-3" role="search">
        <input
          name="sku"
          defaultValue={q.sku}
          placeholder="Search SKU prefix"
          aria-label="Search SKU"
          className="border-line bg-surface h-10 rounded-md border px-3 text-sm"
        />
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="low" value="1" defaultChecked={q.lowOnly} /> Low
          stock only
        </label>
        <button className="border-wine text-wine h-10 rounded-md border px-4 text-sm">
          Filter
        </button>
      </form>

      <div className="border-line bg-surface overflow-x-auto rounded-lg border">
        <table className="w-full min-w-[48rem] text-left text-sm">
          <thead className="border-line text-ink-muted border-b">
            <tr>
              {[
                "SKU",
                "Product",
                "Source",
                "Location",
                "On hand",
                "Held",
                "Available",
              ].map((h) => (
                <th key={h} className="px-3 py-2.5 font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.items.map((r) => (
              <tr key={r.balanceId} className="border-line border-b last:border-0">
                <td className="px-3 py-2 font-mono text-xs">{r.sku}</td>
                <td className="px-3 py-2">
                  {r.productName}{" "}
                  <span className="text-ink-muted">
                    · {r.color} {r.size}
                  </span>
                </td>
                <td className="px-3 py-2">
                  {r.sourceType === "OWN" ? "Own" : "Supplier"}
                </td>
                <td className="px-3 py-2">{r.location}</td>
                <td className="px-3 py-2">{r.onHand}</td>
                <td className="px-3 py-2">{r.reserved}</td>
                <td className="px-3 py-2">
                  {r.available} {r.low ? <Badge tone="warning">Low</Badge> : null}
                </td>
              </tr>
            ))}
            {data.items.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-ink-muted px-3 py-8 text-center">
                  No stock records yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
      <p className="text-ink-muted text-sm">
        {data.total} records · page {data.page} of {data.totalPages}
        {data.page < data.totalPages ? (
          <>
            {" "}
            ·{" "}
            <Link
              className="text-wine underline"
              href={`?page=${data.page + 1}${q.sku ? `&sku=${q.sku}` : ""}${q.lowOnly ? "&low=1" : ""}`}
            >
              Next
            </Link>
          </>
        ) : null}
      </p>
    </div>
  );
}

export default function InventoryPage(props: PageProps<"/admin/inventory">) {
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-wine text-4xl">Inventory</h1>
        <nav className="text-wine flex gap-4 text-sm" aria-label="Inventory sections">
          <Link href="/admin/warehouses" className="underline">
            Warehouses
          </Link>
          <Link href="/admin/suppliers" className="underline">
            Suppliers
          </Link>
        </nav>
      </div>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Stock searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}
