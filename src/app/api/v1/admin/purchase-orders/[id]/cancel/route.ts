import { ok } from "@/lib/api/response";
import { route } from "@/lib/api/handler";
import { requireApiStaff } from "@/modules/auth/api-guards";
import { cancelPurchaseOrder } from "@/modules/inventory/inventory-admin.service";

export const POST = route<RouteContext<"/api/v1/admin/purchase-orders/[id]/cancel">>(
  async (_request, { params }) => {
    await requireApiStaff("inventory.write");
    await cancelPurchaseOrder((await params).id);
    return ok({ id: (await params).id });
  },
);
