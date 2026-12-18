import { created, ok, readJson } from "@/lib/api/response";
import { queryOf, route } from "@/lib/api/handler";
import { requireApiStaff } from "@/modules/auth/api-guards";
import {
  createPurchaseOrder,
  listPurchaseOrders,
} from "@/modules/inventory/inventory-admin.service";
import { poListQuerySchema, purchaseOrderInputSchema } from "@/modules/inventory/schemas";

export const GET = route(async (request) => {
  await requireApiStaff("inventory.read");
  return ok(await listPurchaseOrders(poListQuerySchema.parse(queryOf(request))));
});
export const POST = route(async (request) => {
  const staff = await requireApiStaff("inventory.write");
  return created(
    await createPurchaseOrder(
      purchaseOrderInputSchema.parse(await readJson(request)),
      staff.id,
    ),
  );
});
