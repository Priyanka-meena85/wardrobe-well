import { route } from "@/lib/api/handler";
import { ok } from "@/lib/api/response";
import { requireApiStaff } from "@/modules/auth/api-guards";
import {
  expirePendingOrders,
  repairConfirmedOrders,
} from "@/modules/orders/order.service";

/** Manual sweep until the scheduler arrives (Milestone 8): cancels unpaid orders past their window. */
export const POST = route(async () => {
  await requireApiStaff("orders.write");
  const expired = await expirePendingOrders();
  const repaired = await repairConfirmedOrders();
  return ok({ expired, repaired });
});
