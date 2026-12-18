import { route } from "@/lib/api/handler";
import { ok, readJson } from "@/lib/api/response";
import { requireApiUser } from "@/modules/auth/api-guards";
import { deleteAddress, updateAddress } from "@/modules/orders/address.service";
import { addressSchema } from "@/modules/orders/schemas";

export const PUT = route<RouteContext<"/api/v1/addresses/[id]">>(async (request, ctx) => {
  const user = await requireApiUser();
  const { id } = await ctx.params;
  const input = addressSchema.parse(await readJson(request));
  return ok(await updateAddress(user.id, id, input), "Address updated");
});

export const DELETE = route<RouteContext<"/api/v1/addresses/[id]">>(
  async (_request, ctx) => {
    const user = await requireApiUser();
    const { id } = await ctx.params;
    await deleteAddress(user.id, id);
    return ok(null, "Address removed");
  },
);
