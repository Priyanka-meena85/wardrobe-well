import type { Metadata } from "next";
import { Suspense } from "react";
import { ReturnsManager } from "@/components/admin/returns-manager";
import { Skeleton } from "@/components/ui/skeleton";
import { connectToDatabase } from "@/lib/db/mongoose";
import { OrderModel } from "@/models";
import { requireStaff } from "@/modules/auth/dal";
import { hasPermission } from "@/modules/auth/permissions";
import { listReturns } from "@/modules/orders/returns.service";

export const metadata: Metadata = { title: "Returns & Exchanges" };

async function Content() {
  const staff = await requireStaff("orders.read", "/admin/returns");
  await connectToDatabase();
  const rows = await listReturns({});
  const orders = await OrderModel.find(
    { _id: { $in: rows.map((r) => r.orderId) } },
    { orderNumber: 1 },
  ).lean();
  const byId = new Map(orders.map((o) => [String(o._id), o.orderNumber]));

  return (
    <ReturnsManager
      canWrite={hasPermission(staff.permissions, "orders.write")}
      rows={rows.map((r) => ({
        id: String(r._id),
        orderNumber: byId.get(String(r.orderId)) ?? String(r.orderId),
        status: r.status,
        requestType: (r as unknown as { requestType?: string }).requestType ?? "RETURN",
        exchangeSize: (r as unknown as { exchangeSize?: string }).exchangeSize,
        refundAmount: r.refundAmount ?? undefined,
        createdAt: (r as unknown as { createdAt: Date }).createdAt.toISOString(),
        items: r.items.map((i) => ({
          quantity: i.quantity,
          reason: i.reason,
          comment: i.comment ?? undefined,
        })),
      }))}
    />
  );
}

export default function ReturnsPage() {
  return (
    <>
      <h1 className="font-display text-wine mb-6 text-4xl">Returns &amp; Exchanges</h1>
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <Content />
      </Suspense>
    </>
  );
}
