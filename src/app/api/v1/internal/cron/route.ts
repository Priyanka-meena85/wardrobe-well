import { getServerEnv } from "@/config/env";
import { AppError } from "@/lib/api/errors";
import { route } from "@/lib/api/handler";
import { ok } from "@/lib/api/response";
import { safeEqual } from "@/modules/auth/session-token";
import { runScheduledJobs } from "@/modules/notifications/jobs";

/**
 * Called by a scheduler (Vercel Cron, a GitHub Action, any cron) with `Authorization: Bearer <CRON_SECRET>`.
 * Disabled entirely until CRON_SECRET is set.
 */
export const POST = route(async (request) => {
  const secret = getServerEnv().CRON_SECRET;
  if (!secret) throw new AppError("NOT_FOUND", "Not found");
  const given = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!safeEqual(given, secret))
    throw new AppError("UNAUTHENTICATED", "Invalid credentials");
  return ok(await runScheduledJobs());
});
