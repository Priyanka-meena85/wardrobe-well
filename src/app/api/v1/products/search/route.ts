import { z } from "zod";
import { ok } from "@/lib/api/response";
import { queryOf, route } from "@/lib/api/handler";
import { listProducts } from "@/modules/catalogue/catalogue.service";
import { listQuerySchema } from "@/modules/catalogue/schemas";

const searchSchema = listQuerySchema.extend({
  q: z.string().trim().min(2, "Enter at least 2 characters").max(100),
});

export const GET = route(async (request) =>
  ok(await listProducts(searchSchema.parse(queryOf(request)))),
);
