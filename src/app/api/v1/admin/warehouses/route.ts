import { created, ok, readJson } from "@/lib/api/response";
import { route } from "@/lib/api/handler";
import { requireApiStaff } from "@/modules/auth/api-guards";
import {
  createWarehouse,
  listWarehouses,
} from "@/modules/inventory/inventory-admin.service";
import { warehouseInputSchema } from "@/modules/inventory/schemas";

export const GET = route(async () => {
  await requireApiStaff("inventory.read");
  return ok(await listWarehouses());
});
export const POST = route(async (request) => {
  await requireApiStaff("inventory.write");
  return created(
    await createWarehouse(warehouseInputSchema.parse(await readJson(request))),
  );
});
