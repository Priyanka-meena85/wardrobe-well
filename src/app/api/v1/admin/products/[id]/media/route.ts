import { created, ok, readJson } from "@/lib/api/response";
import { route } from "@/lib/api/handler";
import { requireApiStaff } from "@/modules/auth/api-guards";
import { addMedia, reorderMedia } from "@/modules/catalogue/catalogue-admin.service";
import { mediaInputSchema, mediaReorderSchema } from "@/modules/catalogue/schemas";

type Ctx = RouteContext<"/api/v1/admin/products/[id]/media">;

export const POST = route<Ctx>(async (request, { params }) => {
  await requireApiStaff("catalogue.write");
  const input = mediaInputSchema.parse(await readJson(request));
  return created(await addMedia((await params).id, input), "Image added");
});

export const PUT = route<Ctx>(async (request, { params }) => {
  await requireApiStaff("catalogue.write");
  const { order } = mediaReorderSchema.parse(await readJson(request));
  await reorderMedia((await params).id, order);
  return ok(null, "Order saved");
});
