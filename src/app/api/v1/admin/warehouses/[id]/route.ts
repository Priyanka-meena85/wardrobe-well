import { ok, readJson } from "@/lib/api/response";
import { route } from "@/lib/api/handler";
import { requireApiStaff } from "@/modules/auth/api-guards";
import { updateWarehouse } from "@/modules/inventory/inventory-admin.service";
import { warehouseUpdateSchema } from "@/modules/inventory/schemas";

export const PATCH = route<RouteContext<"/api/v1/admin/warehouses/[id]">>(
  async (request, { params }) => {
    await requireApiStaff("inventory.write");
    return ok(
      await updateWarehouse(
        (await params).id,
        warehouseUpdateSchema.parse(await readJson(request)),
      ),
    );
  },
);
