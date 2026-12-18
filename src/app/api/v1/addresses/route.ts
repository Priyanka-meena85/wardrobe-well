import { route } from "@/lib/api/handler";
import { created, ok, readJson } from "@/lib/api/response";
import { requireApiUser } from "@/modules/auth/api-guards";
import { createAddress, listAddresses } from "@/modules/orders/address.service";
import { addressSchema } from "@/modules/orders/schemas";

export const GET = route(async () => {
  const user = await requireApiUser();
  return ok(await listAddresses(user.id));
});

export const POST = route(async (request) => {
  const user = await requireApiUser();
  const input = addressSchema.parse(await readJson(request));
  return created(await createAddress(user.id, input), "Address saved");
});
