import { route } from "@/lib/api/handler";
import { ok } from "@/lib/api/response";
import { requireApiUser } from "@/modules/auth/api-guards";
import { getInvoiceForUser } from "@/modules/orders/order-views";

export const GET = route<RouteContext<"/api/v1/orders/[orderNumber]/invoice">>(
  async (_request, ctx) => {
    const user = await requireApiUser();
    const { orderNumber } = await ctx.params;
    const i = await getInvoiceForUser(user.id, orderNumber);
    return ok({
      invoiceNumber: i.invoiceNumber,
      issuedAt: i.issuedAt,
      seller: i.seller,
      billTo: i.billTo,
      lines: i.lines,
      shipping: i.shipping,
      codFee: i.codFee,
      total: i.total,
      intraState: i.intraState,
    });
  },
);
