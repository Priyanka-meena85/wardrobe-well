import { ok } from "@/lib/api/response";
import { route } from "@/lib/api/handler";
import { getCartView } from "@/modules/cart/cart.service";
import { resolveCartOwner } from "@/modules/cart/identity";

export const GET = route(async () =>
  ok(await getCartView(await resolveCartOwner(false))),
);
