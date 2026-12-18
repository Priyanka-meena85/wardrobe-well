import { route } from "@/lib/api/handler";
import { ok, readJson } from "@/lib/api/response";
import { requireApiUser } from "@/modules/auth/api-guards";
import { cancelOrder } from "@/modules/orders/order.service";
import { getOrderDetailForUser } from "@/modules/orders/order-views";
import { cancelSchema } from "@/modules/orders/schemas";

export const POST = route<RouteContext<"/api/v1/orders/[orderNumber]/cancel">>(
  async (request, ctx) => {
    const user = await requireApiUser();
    const { orderNumber } = await ctx.params;
    const { reason } = cancelSchema.parse(await readJson(request).catch(() => ({})));
    const detail = await getOrderDetailForUser(user.id, orderNumber); // also proves ownership
    await cancelOrder({ orderId: detail.order.id, reason, customerId: user.id });
    return ok(await getOrderDetailForUser(user.id, orderNumber), "Order cancelled");
  },
);
