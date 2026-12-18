import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductionManager } from "@/components/admin/production-manager";
import { Skeleton } from "@/components/ui/skeleton";
import { connectToDatabase } from "@/lib/db/mongoose";
import { ProductModel, ProductVariantModel } from "@/models";
import { requireStaff } from "@/modules/auth/dal";
import { hasPermission } from "@/modules/auth/permissions";
import { listProductionOrders } from "@/modules/inventory/inventory-admin.service";

export const metadata: Metadata = { title: "Production & Stitching" };

async function Content() {
  const staff = await requireStaff("inventory.read", "/admin/production");
  await connectToDatabase();
  const data = await listProductionOrders({ page: 1 });
  const variants = await ProductVariantModel.find({
    _id: { $in: data.items.map((i) => i.variantId) },
  }).lean();
  const products = await ProductModel.find(
    { _id: { $in: variants.map((v) => v.productId) } },
    { name: 1 },
  ).lean();

  const vById = new Map(variants.map((v) => [String(v._id), v]));
  const pById = new Map(products.map((p) => [String(p._id), p.name]));

  return (
    <ProductionManager
      canWrite={hasPermission(staff.permissions, "inventory.write")}
      orders={data.items.map((o) => {
        const v = vById.get(String(o.variantId));
        return {
          id: o.id,
          sku: v?.sku ?? "—",
          productName: v ? (pById.get(String(v.productId)) ?? "Product") : "Product",
          quantity: o.quantity,
          status: o.status,
          dueDate: o.dueDate ? new Date(o.dueDate).toISOString() : undefined,
          referenceId: o.referenceId ?? undefined,
          customisation:
            (o.customisation as Record<string, string | undefined> | undefined) ??
            undefined,
        };
      })}
    />
  );
}

export default function ProductionPage() {
  return (
    <>
      <h1 className="font-display text-wine mb-6 text-4xl">Made-to-Order Production</h1>
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <Content />
      </Suspense>
    </>
  );
}
