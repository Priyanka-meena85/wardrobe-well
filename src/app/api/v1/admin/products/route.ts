import { z } from "zod";
import { created, ok, readJson } from "@/lib/api/response";
import { queryOf, route } from "@/lib/api/handler";
import { requireApiStaff } from "@/modules/auth/api-guards";
import {
  createProduct,
  listAdminProducts,
} from "@/modules/catalogue/catalogue-admin.service";
import { PRODUCT_STATUSES } from "@/modules/catalogue/constants";
import { productInputSchema } from "@/modules/catalogue/schemas";

const querySchema = z.object({
  status: z.enum(PRODUCT_STATUSES).optional(),
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
});

export const GET = route(async (request) => {
  await requireApiStaff("catalogue.read");
  return ok(await listAdminProducts(querySchema.parse(queryOf(request))));
});

export const POST = route(async (request) => {
  const staff = await requireApiStaff("catalogue.write");
  const input = productInputSchema.parse(await readJson(request));
  return created(await createProduct(input, staff.id), "Draft product created");
});
