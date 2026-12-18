import { route } from "@/lib/api/handler";
import { ok } from "@/lib/api/response";
import { requireApiUser } from "@/modules/auth/api-guards";
import { clearSessionCookie } from "@/modules/auth/cookies";
import { revokeAllSessionsForUser } from "@/modules/auth/session.service";

export const POST = route(async () => {
  const user = await requireApiUser();
  await revokeAllSessionsForUser(user.id);
  await clearSessionCookie();
  return ok(null, "Signed out from all devices");
});
