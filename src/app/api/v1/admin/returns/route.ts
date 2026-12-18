import { queryOf, route } from "@/lib/api/handler";
import { ok } from "@/lib/api/response";
import { requireApiStaff } from "@/modules/auth/api-guards";
import { listReturns } from "@/modules/orders/returns.service";

export const GET = route(async (request) => {
  await requireApiStaff("orders.read");
  const rows = await listReturns({ status: queryOf(request).status });
  return ok(
    rows.map((r) => ({
      id: String(r._id),
      orderId: String(r.orderId),
      status: r.status,
      items: r.items.map((i) => ({
        itemId: String(i.itemId),
        quantity: i.quantity,
        reason: i.reason,
        comment: i.comment,
      })),
      refundAmount: r.refundAmount,
      createdAt: r.createdAt,
    })),
  );
});
