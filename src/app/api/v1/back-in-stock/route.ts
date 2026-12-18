import { route } from "@/lib/api/handler";
import { ok, readJson } from "@/lib/api/response";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import {
  backInStockSchema,
  requestBackInStock,
} from "@/modules/notifications/lifecycle.service";

export const POST = route(async (request) => {
  await rateLimit(`bis:${clientKey(request)}`, 20, 3600);
  await requestBackInStock(backInStockSchema.parse(await readJson(request)));
  return ok(null, "We will email you when it is back");
});
