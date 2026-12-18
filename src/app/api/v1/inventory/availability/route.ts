import { ok } from "@/lib/api/response";
import { queryOf, route } from "@/lib/api/handler";
import { getPublicAvailability } from "@/modules/inventory/inventory.service";
import { availabilityQuerySchema } from "@/modules/inventory/schemas";

/** Customer-safe stock status. Never returns raw counts or supplier details. */
export const GET = route(async (request) => {
  const { variantIds } = availabilityQuerySchema.parse(queryOf(request));
  return ok(await getPublicAvailability(variantIds));
});
