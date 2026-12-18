import { ok, readJson } from "@/lib/api/response";
import { route } from "@/lib/api/handler";
import { requireApiUser } from "@/modules/auth/api-guards";
import { cancelCheckout, reserveForCheckout } from "@/modules/cart/checkout.service";
import { checkoutSchema } from "@/modules/cart/schemas";

/** Holds stock while the customer pays. Requires sign-in: orders belong to an account. */
export const POST = route(async (request) => {
  const user = await requireApiUser();
  const { paymentMethod } = checkoutSchema.parse(await readJson(request));
  const r = await reserveForCheckout(user.id, paymentMethod);
  return ok({ expiresAt: r.expiresAt, view: r.view }, "Stock held for you");
});

export const DELETE = route(async () => {
  const user = await requireApiUser();
  return ok({ released: await cancelCheckout(user.id) });
});
