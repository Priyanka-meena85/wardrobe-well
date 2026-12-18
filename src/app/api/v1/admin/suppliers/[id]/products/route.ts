import { created, readJson } from "@/lib/api/response";
import { route } from "@/lib/api/handler";
import { requireApiStaff } from "@/modules/auth/api-guards";
import { mapSupplierVariant } from "@/modules/inventory/inventory.service";
import { mapSupplierVariantSchema } from "@/modules/inventory/schemas";

/** Assign a variant to a supplier so they can report stock for it. */
export const POST = route<RouteContext<"/api/v1/admin/suppliers/[id]/products">>(
  async (request, { params }) => {
    await requireApiStaff("inventory.write");
    const body = mapSupplierVariantSchema.parse(await readJson(request));
    return created(
      await mapSupplierVariant((await params).id, body.variantId, body.unitCost),
      "Variant assigned",
    );
  },
);
