import { created, ok, readJson } from "@/lib/api/response";
import { route } from "@/lib/api/handler";
import { requireApiStaff } from "@/modules/auth/api-guards";
import {
  createSupplier,
  listSuppliers,
} from "@/modules/inventory/inventory-admin.service";
import { supplierInputSchema } from "@/modules/inventory/schemas";

export const GET = route(async () => {
  await requireApiStaff("inventory.read");
  return ok(await listSuppliers());
});
export const POST = route(async (request) => {
  await requireApiStaff("inventory.write");
  return created(
    await createSupplier(supplierInputSchema.parse(await readJson(request))),
  );
});
