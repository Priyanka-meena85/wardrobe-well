import { z } from "zod";
import { ok } from "@/lib/api/response";
import { queryOf, route } from "@/lib/api/handler";
import { requireApiStaff } from "@/modules/auth/api-guards";
import { listMovements } from "@/modules/inventory/inventory-admin.service";

export const GET = route(async (request) => {
  await requireApiStaff("inventory.read");
  const { variantId } = z
    .object({ variantId: z.string().regex(/^[a-f0-9]{24}$/i) })
    .parse(queryOf(request));
  return ok(await listMovements(variantId));
});
