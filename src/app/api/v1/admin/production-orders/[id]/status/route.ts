import { ok, readJson } from "@/lib/api/response";
import { route } from "@/lib/api/handler";
import { requireApiStaff } from "@/modules/auth/api-guards";
import { updateProductionStatus } from "@/modules/inventory/inventory-admin.service";
import { productionStatusSchema } from "@/modules/inventory/schemas";

export const POST = route<RouteContext<"/api/v1/admin/production-orders/[id]/status">>(
  async (request, { params }) => {
    const staff = await requireApiStaff("inventory.write");
    const { status } = productionStatusSchema.parse(await readJson(request));
    await updateProductionStatus((await params).id, status, staff.id);
    return ok({ status });
  },
);
