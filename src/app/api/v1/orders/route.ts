import { queryOf, route } from "@/lib/api/handler";
import { created, ok, readJson } from "@/lib/api/response";
import { requireApiUser } from "@/modules/auth/api-guards";
import { placeOrder } from "@/modules/orders/order.service";
import { listOrdersForUser, toOrderView } from "@/modules/orders/order-views";
import { placeOrderSchema } from "@/modules/orders/schemas";

export const GET = route(async (request) => {
  const user = await requireApiUser();
  const page = Math.max(1, Number(queryOf(request).page) || 1);
  return ok(await listOrdersForUser(user.id, page));
});

export const POST = route(async (request) => {
  const user = await requireApiUser();
  if (user.accountType !== "CUSTOMER") {
    const { AppError } = await import("@/lib/api/errors");
    throw new AppError("FORBIDDEN", "Only customer accounts can place orders");
  }
  const input = placeOrderSchema.parse(await readJson(request));
  const { order, intent } = await placeOrder(user.id, input);
  return created({ order: toOrderView(order), payment: intent }, "Order placed");
});
