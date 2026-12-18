import type { Metadata } from "next";
import { Suspense } from "react";
import { PurchaseOrdersManager } from "@/components/admin/purchase-orders-manager";
import { Skeleton } from "@/components/ui/skeleton";
import { connectToDatabase } from "@/lib/db/mongoose";
import { ProductVariantModel, SupplierModel, WarehouseModel } from "@/models";
import { requireStaff } from "@/modules/auth/dal";
import { hasPermission } from "@/modules/auth/permissions";
import { listPurchaseOrders } from "@/modules/inventory/inventory-admin.service";

export const metadata: Metadata = { title: "Purchase Orders" };

async function Content() {
  const staff = await requireStaff("inventory.read", "/admin/purchase-orders");
  await connectToDatabase();
  const [pos, suppliers, warehouses, variants] = await Promise.all([
    listPurchaseOrders({ page: 1 }),
    SupplierModel.find({ status: "ACTIVE" }).sort({ name: 1 }).lean(),
    WarehouseModel.find({ status: "ACTIVE" }).sort({ name: 1 }).lean(),
    ProductVariantModel.find({ status: "ACTIVE" }, { sku: 1, size: 1, color: 1 })
      .sort({ sku: 1 })
      .limit(300)
      .lean(),
  ]);

  const supMap = new Map(suppliers.map((s) => [String(s._id), s.name]));
  const whMap = new Map(warehouses.map((w) => [String(w._id), w.name]));

  return (
    <PurchaseOrdersManager
      canWrite={hasPermission(staff.permissions, "inventory.write")}
      suppliers={suppliers.map((s) => ({
        id: String(s._id),
        label: `${s.name} (${s.code})`,
      }))}
      warehouses={warehouses.map((w) => ({
        id: String(w._id),
        label: `${w.name} (${w.code})`,
      }))}
      variants={variants.map((v) => ({
        id: String(v._id),
        label: `${v.sku} · ${v.color} ${v.size}`,
      }))}
      orders={pos.items.map((po) => ({
        id: po.id,
        poNumber: po.poNumber,
        supplierName: supMap.get(String(po.supplierId)) ?? "Supplier",
        warehouseName: whMap.get(String(po.warehouseId)) ?? "Warehouse",
        status: po.status,
        notes: po.notes ?? undefined,
        lines: po.lines.map((l) => ({
          id: String(l._id),
          sku: l.sku ?? "",
          quantity: l.quantity,
          receivedQuantity: l.receivedQuantity ?? 0,
          unitCost: l.unitCost,
        })),
      }))}
    />
  );
}

export default function PurchaseOrdersPage() {
  return (
    <>
      <h1 className="font-display text-wine mb-6 text-4xl">Purchase Orders</h1>
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <Content />
      </Suspense>
    </>
  );
}
