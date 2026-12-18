import { route } from "@/lib/api/handler";
import { created, readJson } from "@/lib/api/response";
import { requireApiUser } from "@/modules/auth/api-guards";
import { requestReturn } from "@/modules/orders/returns.service";
import { returnRequestSchema } from "@/modules/orders/schemas";

export const POST = route<RouteContext<"/api/v1/orders/[orderNumber]/returns">>(
  async (request, ctx) => {
    const user = await requireApiUser();
    const { orderNumber } = await ctx.params;
    const { items, requestType, exchangeSize } = returnRequestSchema.parse(
      await readJson(request),
    );
    const r = await requestReturn(user.id, orderNumber, items, new Date(), {
      requestType,
      exchangeSize,
    });
    return created(
      { id: String(r._id), status: r.status },
      requestType === "EXCHANGE" ? "Exchange requested" : "Return requested",
    );
  },
);
