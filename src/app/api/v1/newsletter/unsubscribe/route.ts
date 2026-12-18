import { z } from "zod";
import { route } from "@/lib/api/handler";
import { ok, readJson } from "@/lib/api/response";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { unsubscribe } from "@/modules/notifications/marketing.service";

export const POST = route(async (request) => {
  await rateLimit(`unsub:${clientKey(request)}`, 30, 3600);
  const { token } = z
    .object({ token: z.string().regex(/^[a-f0-9]{48}$/) })
    .parse(await readJson(request));
  await unsubscribe(token);
  return ok(null, "You have been unsubscribed");
});
