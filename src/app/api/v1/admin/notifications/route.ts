import { route } from "@/lib/api/handler";
import { ok } from "@/lib/api/response";
import { requireApiStaff } from "@/modules/auth/api-guards";
import {
  outboxSummary,
  processOutbox,
  retryFailed,
} from "@/modules/notifications/outbox.service";

export const GET = route(async () => {
  await requireApiStaff("marketing.write");
  return ok(await outboxSummary());
});

/** Send what is due now, or re-queue failed messages ({"retryFailed": true}). */
export const POST = route(async (request) => {
  await requireApiStaff("marketing.write");
  const body = (await request.json().catch(() => ({}))) as { retryFailed?: boolean };
  const requeued = body.retryFailed ? await retryFailed() : 0;
  return ok({ requeued, ...(await processOutbox()) });
});
