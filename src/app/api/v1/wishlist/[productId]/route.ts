import { z } from "zod";
import { ok } from "@/lib/api/response";
import { route } from "@/lib/api/handler";
import { requireApiUser } from "@/modules/auth/api-guards";
import { removeFromWishlist } from "@/modules/cart/wishlist.service";

export const DELETE = route<RouteContext<"/api/v1/wishlist/[productId]">>(
  async (_request, { params }) => {
    const user = await requireApiUser();
    const productId = z
      .string()
      .regex(/^[a-f0-9]{24}$/i)
      .parse((await params).productId);
    await removeFromWishlist(user.id, productId);
    return ok({ productId }, "Removed from wishlist");
  },
);
