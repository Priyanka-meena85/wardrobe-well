import { AppError } from "@/lib/api/errors";
import { ok, readJson } from "@/lib/api/response";
import { route } from "@/lib/api/handler";
import { requireApiStaff } from "@/modules/auth/api-guards";
import { updateProduct } from "@/modules/catalogue/catalogue-admin.service";
import { getProductForAdmin } from "@/modules/catalogue/catalogue.service";
import { productUpdateSchema } from "@/modules/catalogue/schemas";

type Ctx = RouteContext<"/api/v1/admin/products/[id]">;

export const GET = route<Ctx>(async (_req, { params }) => {
  await requireApiStaff("catalogue.read");
  const product = await getProductForAdmin((await params).id);
  if (!product) throw new AppError("NOT_FOUND", "Product not found");
  return ok(product);
});

export const PATCH = route<Ctx>(async (request, { params }) => {
  const staff = await requireApiStaff("catalogue.write");
  const { id } = await params;
  await updateProduct(id, productUpdateSchema.parse(await readJson(request)), staff.id);
  return ok(await getProductForAdmin(id), "Product saved");
});
