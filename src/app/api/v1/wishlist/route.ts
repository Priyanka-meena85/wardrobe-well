import { ok, readJson } from "@/lib/api/response";
import { route } from "@/lib/api/handler";
import { requireApiUser } from "@/modules/auth/api-guards";
import { wishlistAddSchema } from "@/modules/cart/schemas";
import { addToWishlist, getWishlist } from "@/modules/cart/wishlist.service";

export const GET = route(async () => ok(await getWishlist((await requireApiUser()).id)));

export const POST = route(async (request) => {
  const user = await requireApiUser();
  const { productId } = wishlistAddSchema.parse(await readJson(request));
  await addToWishlist(user.id, productId);
  return ok({ productId }, "Saved to wishlist");
});
