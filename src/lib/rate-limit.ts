import "server-only";
import { AppError } from "@/lib/api/errors";
import { connectToDatabase } from "@/lib/db/mongoose";
import { RateLimitModel } from "@/models";

/**
 * Allow at most `limit` calls per `windowSec` for a key (e.g. "newsletter:<ip>").
 * One atomic upsert-and-increment per call, so concurrent requests cannot slip past the limit.
 */
export async function rateLimit(
  key: string,
  limit: number,
  windowSec: number,
  now = Date.now(),
) {
  await connectToDatabase();
  const windowStart = Math.floor(now / (windowSec * 1000)) * windowSec * 1000;
  const doc = await RateLimitModel.findOneAndUpdate(
    { key: key.slice(0, 200), windowStart },
    {
      $inc: { count: 1 },
      $setOnInsert: { expiresAt: new Date(windowStart + windowSec * 1000 + 60_000) },
    },
    { upsert: true, returnDocument: "after" },
  ).lean();
  if (doc.count > limit) {
    throw new AppError(
      "RATE_LIMITED",
      "Too many requests. Please try again in a little while.",
    );
  }
}

/** Best-effort client address for limiting; falls back to a shared bucket so limits still apply. */
export function clientKey(request: Request) {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}
