import { ok } from "@/lib/api/response";
import { queryOf, route } from "@/lib/api/handler";
import { requireApiStaff } from "@/modules/auth/api-guards";
import { listProductionOrders } from "@/modules/inventory/inventory-admin.service";
import { productionListQuerySchema } from "@/modules/inventory/schemas";

export const GET = route(async (request) => {
  await requireApiStaff("inventory.read");
  return ok(
    await listProductionOrders(productionListQuerySchema.parse(queryOf(request))),
  );
});
