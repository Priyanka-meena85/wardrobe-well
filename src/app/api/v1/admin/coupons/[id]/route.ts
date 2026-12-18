import { ok, readJson } from "@/lib/api/response";
import { route } from "@/lib/api/handler";
import { requireApiStaff } from "@/modules/auth/api-guards";
import { couponUpdateSchema, updateCoupon } from "@/modules/pricing/coupons.service";

export const PATCH = route<RouteContext<"/api/v1/admin/coupons/[id]">>(
  async (request, { params }) => {
    await requireApiStaff("marketing.write");
    return ok(
      await updateCoupon(
        (await params).id,
        couponUpdateSchema.parse(await readJson(request)),
      ),
    );
  },
);
