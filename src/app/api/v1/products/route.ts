import { ok } from "@/lib/api/response";
import { queryOf, route } from "@/lib/api/handler";
import { listProducts } from "@/modules/catalogue/catalogue.service";
import { listQuerySchema } from "@/modules/catalogue/schemas";

export const GET = route(async (request) =>
  ok(await listProducts(listQuerySchema.parse(queryOf(request)))),
);
