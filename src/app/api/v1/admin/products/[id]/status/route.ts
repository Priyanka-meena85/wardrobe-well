import { ok, readJson } from "@/lib/api/response";
import { route } from "@/lib/api/handler";
import { requireApiStaff } from "@/modules/auth/api-guards";
import { changeProductStatus } from "@/modules/catalogue/catalogue-admin.service";
import { statusChangeSchema } from "@/modules/catalogue/schemas";

export const POST = route<RouteContext<"/api/v1/admin/products/[id]/status">>(
  async (request, { params }) => {
    const staff = await requireApiStaff("catalogue.publish");
    const { status } = statusChangeSchema.parse(await readJson(request));
    await changeProductStatus((await params).id, status, staff.id);
    return ok({ status }, `Product ${status.toLowerCase()}`);
  },
);
