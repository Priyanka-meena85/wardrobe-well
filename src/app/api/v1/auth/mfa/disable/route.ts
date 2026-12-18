import { z } from "zod";
import { route } from "@/lib/api/handler";
import { ok, readJson } from "@/lib/api/response";
import { rateLimit } from "@/lib/rate-limit";
import { requireApiUser } from "@/modules/auth/api-guards";
import { disableMfa } from "@/modules/auth/mfa.service";

export const POST = route(async (request) => {
  const user = await requireApiUser();
  await rateLimit(`mfa-disable:${user.id}`, 5, 900);
  const b = z
    .object({
      password: z.string().min(1).max(72),
      code: z.string().trim().min(6).max(16),
    })
    .parse(await readJson(request));
  await disableMfa(user.id, b.password, b.code);
  return ok(null, "Two-step verification is off. Please sign in again.");
});
