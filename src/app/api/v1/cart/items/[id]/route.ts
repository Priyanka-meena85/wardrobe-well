import { z } from "zod";
import { ok, readJson } from "@/lib/api/response";
import { route } from "@/lib/api/handler";
import { getCartView, removeItem, setQuantity } from "@/modules/cart/cart.service";
import { resolveCartOwner } from "@/modules/cart/identity";
import { setQuantitySchema } from "@/modules/cart/schemas";

const idSchema = z.string().regex(/^[a-f0-9]{24}$/i);

export const PATCH = route<RouteContext<"/api/v1/cart/items/[id]">>(
  async (request, { params }) => {
    const id = idSchema.parse((await params).id);
    const { quantity } = setQuantitySchema.parse(await readJson(request));
    const owner = (await resolveCartOwner(true))!;
    await setQuantity(owner, id, quantity);
    return ok(await getCartView(owner));
  },
);

export const DELETE = route<RouteContext<"/api/v1/cart/items/[id]">>(
  async (_request, { params }) => {
    const id = idSchema.parse((await params).id);
    const owner = (await resolveCartOwner(true))!;
    await removeItem(owner, id);
    return ok(await getCartView(owner), "Removed from bag");
  },
);
