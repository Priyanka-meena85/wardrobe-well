import { z } from "zod";
import { route } from "@/lib/api/handler";
import { ok, readJson } from "@/lib/api/response";
import { rateLimit } from "@/lib/rate-limit";
import { requireApiUser } from "@/modules/auth/api-guards";
import { enableMfa } from "@/modules/auth/mfa.service";

export const POST = route(async (request) => {
  const user = await requireApiUser();
  await rateLimit(`mfa-enable:${user.id}`, 10, 900);
  const { code } = z
    .object({
      code: z
        .string()
        .trim()
        .regex(/^\d{6}$/, "Enter the 6-digit code"),
    })
    .parse(await readJson(request));
  return ok(await enableMfa(user.id, code), "Two-step verification is on");
});
