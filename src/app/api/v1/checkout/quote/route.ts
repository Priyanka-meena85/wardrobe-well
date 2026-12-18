import { ok, readJson } from "@/lib/api/response";
import { route } from "@/lib/api/handler";
import { quoteCheckout } from "@/modules/cart/checkout.service";
import { resolveCartOwner } from "@/modules/cart/identity";
import { checkoutSchema } from "@/modules/cart/schemas";

export const POST = route(async (request) => {
  const { paymentMethod } = checkoutSchema.parse(await readJson(request));
  return ok(await quoteCheckout(await resolveCartOwner(false), paymentMethod));
});
