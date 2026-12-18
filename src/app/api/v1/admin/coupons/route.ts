import { created, ok, readJson } from "@/lib/api/response";
import { route } from "@/lib/api/handler";
import { requireApiStaff } from "@/modules/auth/api-guards";
import {
  couponInputSchema,
  createCoupon,
  listCoupons,
} from "@/modules/pricing/coupons.service";

export const GET = route(async () => {
  await requireApiStaff("marketing.write");
  return ok(await listCoupons());
});
export const POST = route(async (request) => {
  await requireApiStaff("marketing.write");
  return created(await createCoupon(couponInputSchema.parse(await readJson(request))));
});
