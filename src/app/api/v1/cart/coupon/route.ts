import { ok, readJson } from "@/lib/api/response";
import { route } from "@/lib/api/handler";
import { applyCoupon, getCartView, removeCoupon } from "@/modules/cart/cart.service";
import { resolveCartOwner } from "@/modules/cart/identity";
import { couponCodeSchema } from "@/modules/cart/schemas";

export const POST = route(async (request) => {
  const { code } = couponCodeSchema.parse(await readJson(request));
  const owner = (await resolveCartOwner(true))!;
  await applyCoupon(owner, code);
  return ok(await getCartView(owner), "Coupon applied");
});

export const DELETE = route(async () => {
  const owner = (await resolveCartOwner(true))!;
  await removeCoupon(owner);
  return ok(await getCartView(owner), "Coupon removed");
});
