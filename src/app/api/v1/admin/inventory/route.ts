import { ok } from "@/lib/api/response";
import { queryOf, route } from "@/lib/api/handler";
import { requireApiStaff } from "@/modules/auth/api-guards";
import { listStock } from "@/modules/inventory/inventory-admin.service";
import { stockListQuerySchema } from "@/modules/inventory/schemas";

export const GET = route(async (request) => {
  await requireApiStaff("inventory.read");
  return ok(await listStock(stockListQuerySchema.parse(queryOf(request))));
});
