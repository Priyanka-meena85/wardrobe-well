import { ok, readJson } from "@/lib/api/response";
import { route } from "@/lib/api/handler";
import { addItem, getCartView } from "@/modules/cart/cart.service";
import { resolveCartOwner } from "@/modules/cart/identity";
import { addItemSchema } from "@/modules/cart/schemas";

export const POST = route(async (request) => {
  const { variantId, quantity, customisation } = addItemSchema.parse(
    await readJson(request),
  );
  const owner = (await resolveCartOwner(true))!;
  await addItem(owner, variantId, quantity, customisation);
  return ok(await getCartView(owner), "Added to bag");
});
