import { ok, readJson } from "@/lib/api/response";
import { route } from "@/lib/api/handler";
import { requireApiStaff } from "@/modules/auth/api-guards";
import { updateSupplier } from "@/modules/inventory/inventory-admin.service";
import { supplierUpdateSchema } from "@/modules/inventory/schemas";

export const PATCH = route<RouteContext<"/api/v1/admin/suppliers/[id]">>(
  async (request, { params }) => {
    await requireApiStaff("inventory.write");
    return ok(
      await updateSupplier(
        (await params).id,
        supplierUpdateSchema.parse(await readJson(request)),
      ),
    );
  },
);
