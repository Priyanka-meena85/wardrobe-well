import { created, readJson } from "@/lib/api/response";
import { route } from "@/lib/api/handler";
import { requireApiStaff } from "@/modules/auth/api-guards";
import { addVariant } from "@/modules/catalogue/catalogue-admin.service";
import { variantInputSchema } from "@/modules/catalogue/schemas";

export const POST = route<RouteContext<"/api/v1/admin/products/[id]/variants">>(
  async (request, { params }) => {
    await requireApiStaff("catalogue.write");
    const input = variantInputSchema.parse(await readJson(request));
    return created(await addVariant((await params).id, input), "Variant added");
  },
);
