import { route } from "@/lib/api/handler";
import { ok } from "@/lib/api/response";
import { requireApiUser } from "@/modules/auth/api-guards";
import { getOrderDetailForUser } from "@/modules/orders/order-views";

export const GET = route<RouteContext<"/api/v1/orders/[orderNumber]">>(
  async (_request, ctx) => {
    const user = await requireApiUser();
    const { orderNumber } = await ctx.params;
    return ok(await getOrderDetailForUser(user.id, orderNumber));
  },
);
