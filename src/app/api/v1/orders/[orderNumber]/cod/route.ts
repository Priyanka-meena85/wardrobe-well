import { route } from "@/lib/api/handler";
import { ok, readJson } from "@/lib/api/response";
import { requireApiUser } from "@/modules/auth/api-guards";
import { checkCodCode, resendCodCode } from "@/modules/orders/cod.service";
import { confirmOrder } from "@/modules/orders/order.service";
import { getOrderDetailForUser } from "@/modules/orders/order-views";
import { codVerifySchema } from "@/modules/orders/schemas";

export const POST = route<RouteContext<"/api/v1/orders/[orderNumber]/cod">>(
  async (request, ctx) => {
    const user = await requireApiUser();
    const { orderNumber } = await ctx.params;
    const { code } = codVerifySchema.parse(await readJson(request));
    const r = await checkCodCode(user.id, orderNumber, code);
    await confirmOrder(r.orderId);
    return ok(await getOrderDetailForUser(user.id, orderNumber), "Order confirmed");
  },
);

/** Send a fresh code (cooldown and cap enforced server-side). */
export const PUT = route<RouteContext<"/api/v1/orders/[orderNumber]/cod">>(
  async (_request, ctx) => {
    const user = await requireApiUser();
    const { orderNumber } = await ctx.params;
    await resendCodCode(user.id, orderNumber);
    return ok(null, "A new code has been sent");
  },
);
