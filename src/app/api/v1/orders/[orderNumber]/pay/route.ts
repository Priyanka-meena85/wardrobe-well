import { route } from "@/lib/api/handler";
import { ok, readJson } from "@/lib/api/response";
import { requireApiUser } from "@/modules/auth/api-guards";
import { getPaymentIntent } from "@/modules/orders/order.service";
import { getOrderDetailForUser } from "@/modules/orders/order-views";
import { paymentFailureSchema, verifyPaymentSchema } from "@/modules/orders/schemas";
import {
  recordPaymentFailure,
  verifyBrowserPayment,
} from "@/modules/payments/payment.service";

/** Browser reports the signed checkout result. Never trusted until the signature checks out. */
export const POST = route<RouteContext<"/api/v1/orders/[orderNumber]/pay">>(
  async (request, ctx) => {
    const user = await requireApiUser();
    const { orderNumber } = await ctx.params;
    const input = verifyPaymentSchema.parse(await readJson(request));
    const { outcome } = await verifyBrowserPayment(user.id, { orderNumber, ...input });
    return ok(
      { outcome, ...(await getOrderDetailForUser(user.id, orderNumber)) },
      "Payment received",
    );
  },
);

/** The customer closed or failed checkout. Only notes it; the order stays open until its window ends. */
export const DELETE = route<RouteContext<"/api/v1/orders/[orderNumber]/pay">>(
  async (request, ctx) => {
    const user = await requireApiUser();
    const { orderNumber } = await ctx.params;
    const { reason } = paymentFailureSchema.parse(
      await readJson(request).catch(() => ({})),
    );
    const detail = await getOrderDetailForUser(user.id, orderNumber);
    const { PaymentModel } = await import("@/models");
    const p = await PaymentModel.findOne({
      orderId: detail.order.id,
      provider: "RAZORPAY",
    }).lean();
    if (p?.providerOrderId) await recordPaymentFailure(p.providerOrderId, reason);
    return ok(null, "Noted");
  },
);

/** Payment details for an order still waiting for payment (lets "Pay now" work after a closed window). */
export const GET = route<RouteContext<"/api/v1/orders/[orderNumber]/pay">>(
  async (_request, ctx) => {
    const user = await requireApiUser();
    const { orderNumber } = await ctx.params;
    return ok(await getPaymentIntent(user.id, orderNumber));
  },
);
