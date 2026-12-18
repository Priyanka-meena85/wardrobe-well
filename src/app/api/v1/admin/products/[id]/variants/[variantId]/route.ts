import { ok, readJson } from "@/lib/api/response";
import { route } from "@/lib/api/handler";
import { requireApiStaff } from "@/modules/auth/api-guards";
import {
  deleteVariant,
  updateVariant,
} from "@/modules/catalogue/catalogue-admin.service";
import { variantInputSchema } from "@/modules/catalogue/schemas";

type Ctx = RouteContext<"/api/v1/admin/products/[id]/variants/[variantId]">;

export const PATCH = route<Ctx>(async (request, { params }) => {
  await requireApiStaff("catalogue.write");
  const { id, variantId } = await params;
  return ok(
    await updateVariant(id, variantId, variantInputSchema.parse(await readJson(request))),
    "Variant saved",
  );
});

export const DELETE = route<Ctx>(async (_req, { params }) => {
  await requireApiStaff("catalogue.write");
  const { id, variantId } = await params;
  await deleteVariant(id, variantId);
  return ok(null, "Variant deleted");
});
