import { ok, readJson } from "@/lib/api/response";
import { route } from "@/lib/api/handler";
import { requireApiStaff } from "@/modules/auth/api-guards";
import { adjustStock } from "@/modules/inventory/inventory.service";
import { adjustStockSchema } from "@/modules/inventory/schemas";

export const POST = route(async (request) => {
  const staff = await requireApiStaff("inventory.write");
  const body = adjustStockSchema.parse(await readJson(request));
  return ok(await adjustStock({ ...body, actorId: staff.id }), "Stock updated");
});
