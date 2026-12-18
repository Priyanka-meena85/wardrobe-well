import { ok } from "@/lib/api/response";
import { route } from "@/lib/api/handler";
import { requireApiStaff } from "@/modules/auth/api-guards";
import { listPendingReviews } from "@/modules/catalogue/review.service";

export const GET = route(async () => {
  await requireApiStaff("catalogue.read");
  return ok(await listPendingReviews());
});
