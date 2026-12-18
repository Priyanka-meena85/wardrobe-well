import { route } from "@/lib/api/handler";
import { ok, readJson } from "@/lib/api/response";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { getStyling, stylistInputSchema } from "@/modules/ai/stylist.service";

/** Public, so it is rate limited: each call may cost real money at the model provider. */
export const POST = route(async (request) => {
  await rateLimit(`stylist:${clientKey(request)}`, 15, 3600);
  const input = stylistInputSchema.parse(await readJson(request));
  return ok(await getStyling(input));
});
