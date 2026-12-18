import { route } from "@/lib/api/handler";
import { ok } from "@/lib/api/response";
import { rateLimit } from "@/lib/rate-limit";
import { requireApiUser } from "@/modules/auth/api-guards";
import { beginMfaSetup } from "@/modules/auth/mfa.service";

export const POST = route(async () => {
  const user = await requireApiUser();
  await rateLimit(`mfa-setup:${user.id}`, 10, 3600);
  return ok(await beginMfaSetup(user.id));
});
