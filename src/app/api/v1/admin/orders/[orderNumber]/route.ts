import { route } from "@/lib/api/handler";
import { ok } from "@/lib/api/response";
import { requireApiStaff } from "@/modules/auth/api-guards";
import { getOrderDetailForStaff } from "@/modules/orders/order-views";
import { listRefunds } from "@/modules/orders/refund.service";

export const GET = route<RouteContext<"/api/v1/admin/orders/[orderNumber]">>(
  async (_request, ctx) => {
    await requireApiStaff("orders.read");
    const { orderNumber } = await ctx.params;
    const detail = await getOrderDetailForStaff(orderNumber);
    const refunds = await listRefunds(detail.order.id);
    return ok({
      ...detail,
      refunds: refunds.map((r) => ({
        id: String(r._id),
        amount: r.amount,
        status: r.status,
        reason: r.reason,
        createdAt: r.createdAt,
      })),
    });
  },
);
