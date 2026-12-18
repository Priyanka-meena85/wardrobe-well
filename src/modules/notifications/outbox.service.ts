import "server-only";
import { getServerEnv } from "@/config/env";
import { connectToDatabase } from "@/lib/db/mongoose";
import { NewsletterSubscriberModel, NotificationModel } from "@/models";
import { getProvider } from "./providers";
import { renderEmail, type TemplateName } from "./templates";

export const MAX_ATTEMPTS = 5;
const backoffMs = (attempt: number) => Math.min(60, 2 ** attempt) * 60_000; // 2, 4, 8, 16, 32 minutes

export type EnqueueInput = {
  template: TemplateName;
  to: string;
  userId?: string;
  payload?: Record<string, unknown>;
  kind?: "TRANSACTIONAL" | "MARKETING";
  /** Same key twice = one message. Build it from the event, e.g. "order:WW100001:CONFIRMED". */
  key: string;
};

/** Queue an email. Returns false if this key was already queued. Never throws into business code. */
export async function enqueueEmail(i: EnqueueInput): Promise<boolean> {
  try {
    await connectToDatabase();
    const provider = getProvider();
    const noProvider = !provider || !provider.email;
    await NotificationModel.create({
      channel: "EMAIL",
      template: i.template,
      to: i.to.toLowerCase(),
      userId: i.userId,
      payload: i.payload ?? {},
      kind: i.kind ?? "TRANSACTIONAL",
      key: i.key,
      // With no email provider, record it as skipped rather than blasting a backlog later.
      ...(noProvider
        ? { status: "SKIPPED", lastError: "No email provider configured" }
        : {}),
    });
    return true;
  } catch (e) {
    if ((e as { code?: number }).code === 11000) return false;
    console.error(
      "[notify] enqueue failed",
      i.template,
      e instanceof Error ? e.message : e,
    );
    return false;
  }
}

/**
 * Send due messages. Each is claimed with one atomic update so two workers never send
 * the same message; failures retry with growing delays, then stay FAILED for a human to see.
 */
export async function processOutbox(limit = 50, now = new Date()) {
  await connectToDatabase();
  const provider = getProvider();
  const out = { sent: 0, retried: 0, failed: 0, recovered: 0 };
  if (!provider || !provider.email) return out;
  const appUrl = getServerEnv().NEXT_PUBLIC_APP_URL;

  // A worker that crashed mid-send leaves PROCESSING rows behind: put them back in line.
  const rec = await NotificationModel.updateMany(
    { status: "PROCESSING", lockedAt: { $lte: new Date(now.getTime() - 10 * 60_000) } },
    { $set: { status: "QUEUED" } },
  );
  out.recovered = rec.modifiedCount;

  for (let n = 0; n < limit; n++) {
    const m = await NotificationModel.findOneAndUpdate(
      { status: "QUEUED", channel: "EMAIL", nextAttemptAt: { $lte: now } },
      { $set: { status: "PROCESSING", lockedAt: now }, $inc: { attempts: 1 } },
      { sort: { nextAttemptAt: 1 }, returnDocument: "after" },
    ).lean();
    if (!m) break;
    try {
      let unsubscribeUrl: string | undefined;
      if (m.kind === "MARKETING") {
        const sub = await NewsletterSubscriberModel.findOne({ email: m.to }).lean();
        if (!sub || sub.status !== "SUBSCRIBED") {
          await NotificationModel.updateOne(
            { _id: m._id },
            { $set: { status: "SKIPPED", lastError: "Not subscribed" } },
          );
          continue;
        }
        unsubscribeUrl = `${appUrl}/unsubscribe?token=${sub.unsubscribeToken}`;
      }
      const r = renderEmail(
        m.template as TemplateName,
        (m.payload ?? {}) as Record<string, unknown>,
        { appUrl, unsubscribeUrl },
      );
      const sent = await provider.sendEmail({ to: m.to, ...r, unsubscribeUrl });
      await NotificationModel.updateOne(
        { _id: m._id },
        {
          $set: { status: "SENT", sentAt: new Date(), providerId: sent.id },
          $unset: { lastError: 1, lockedAt: 1 },
        },
      );
      out.sent++;
    } catch (e) {
      const msg = (e instanceof Error ? e.message : "send failed").slice(0, 300);
      if (m.attempts >= MAX_ATTEMPTS) {
        await NotificationModel.updateOne(
          { _id: m._id },
          { $set: { status: "FAILED", lastError: msg }, $unset: { lockedAt: 1 } },
        );
        out.failed++;
      } else {
        await NotificationModel.updateOne(
          { _id: m._id },
          {
            $set: {
              status: "QUEUED",
              lastError: msg,
              nextAttemptAt: new Date(now.getTime() + backoffMs(m.attempts)),
            },
            $unset: { lockedAt: 1 },
          },
        );
        out.retried++;
      }
    }
  }
  return out;
}

export async function retryFailed() {
  await connectToDatabase();
  const r = await NotificationModel.updateMany(
    { status: "FAILED" },
    { $set: { status: "QUEUED", attempts: 0, nextAttemptAt: new Date() } },
  );
  return r.modifiedCount;
}

export async function outboxSummary() {
  await connectToDatabase();
  const [by, recent] = await Promise.all([
    NotificationModel.aggregate<{ _id: string; n: number }>([
      { $group: { _id: "$status", n: { $sum: 1 } } },
    ]),
    NotificationModel.find({ status: { $in: ["FAILED", "SKIPPED"] } })
      .sort({ updatedAt: -1 })
      .limit(20)
      .lean(),
  ]);
  return {
    byStatus: Object.fromEntries(by.map((b) => [b._id, b.n])) as Record<string, number>,
    problems: recent.map((r) => ({
      id: String(r._id),
      template: r.template,
      to: r.to,
      status: r.status,
      error: r.lastError,
      at: r.updatedAt,
    })),
  };
}
