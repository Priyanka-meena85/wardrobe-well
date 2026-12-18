import { route } from "@/lib/api/handler";
import { ok, readJson } from "@/lib/api/response";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { subscribe, subscribeSchema } from "@/modules/notifications/marketing.service";

export const POST = route(async (request) => {
  await rateLimit(`newsletter:${clientKey(request)}`, 10, 3600);
  const { email, source } = subscribeSchema.parse(await readJson(request));
  await subscribe(email, source ?? "footer");
  // Same reply whether or not they were already subscribed.
  return ok(null, "Thank you. You are subscribed");
});
