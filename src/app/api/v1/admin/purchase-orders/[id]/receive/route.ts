import { ok, readJson } from "@/lib/api/response";
import { route } from "@/lib/api/handler";
import { requireApiStaff } from "@/modules/auth/api-guards";
import { receivePurchaseOrder } from "@/modules/inventory/inventory-admin.service";
import { receiveSchema } from "@/modules/inventory/schemas";

export const POST = route<RouteContext<"/api/v1/admin/purchase-orders/[id]/receive">>(
  async (request, { params }) => {
    const staff = await requireApiStaff("inventory.write");
    const { receipts } = receiveSchema.parse(await readJson(request));
    return ok(
      await receivePurchaseOrder((await params).id, receipts, staff.id),
      "Goods received",
    );
  },
);
