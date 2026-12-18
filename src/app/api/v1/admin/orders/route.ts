import { queryOf, route } from "@/lib/api/handler";
import { ok } from "@/lib/api/response";
import { requireApiStaff } from "@/modules/auth/api-guards";
import { listOrdersForStaff } from "@/modules/orders/order-views";

export const GET = route(async (request) => {
  await requireApiStaff("orders.read");
  const q = queryOf(request);
  return ok(
    await listOrdersForStaff({
      status: q.status,
      q: q.q,
      page: Math.max(1, Number(q.page) || 1),
    }),
  );
});
