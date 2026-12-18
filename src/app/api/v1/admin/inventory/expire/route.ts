import { ok } from "@/lib/api/response";
import { route } from "@/lib/api/handler";
import { requireApiStaff } from "@/modules/auth/api-guards";
import { expireReservations } from "@/modules/inventory/inventory.service";

/** Frees customer holds past their expiry. Scheduled automatically in Milestone 8. */
export const POST = route(async () => {
  await requireApiStaff("inventory.write");
  return ok({ expired: await expireReservations() });
});
