import "server-only";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { AppError } from "@/lib/api/errors";
import { connectToDatabase } from "@/lib/db/mongoose";
import { CampaignModel, NewsletterSubscriberModel, NotificationModel } from "@/models";
import { toObjectId } from "@/modules/catalogue/catalogue.service";
import { emailSchema } from "@/modules/auth/schemas";
import { enqueueEmail } from "./outbox.service";

export const subscribeSchema = z.object({
  email: emailSchema,
  source: z.string().trim().max(40).optional(),
});
export const campaignSchema = z.object({
  name: z.string().trim().min(2).max(120),
  subject: z.string().trim().min(3).max(150),
  body: z.string().trim().min(10).max(5000),
  ctaLabel: z.string().trim().max(40).optional(),
  // https only: campaigns must not carry javascript: or other schemes into emails.
  ctaUrl: z
    .string()
    .trim()
    .url()
    .refine(
      (u) => u.startsWith("https://") || u.startsWith("http://localhost"),
      "Use an https link",
    )
    .optional(),
});

/** Subscribing again after unsubscribing is a fresh, explicit choice by the person. */
export async function subscribe(email: string, source = "footer") {
  await connectToDatabase();
  const token = randomBytes(24).toString("hex");
  const existing = await NewsletterSubscriberModel.findOne({ email }).lean();
  if (existing) {
    if (existing.status === "UNSUBSCRIBED") {
      await NewsletterSubscriberModel.updateOne(
        { _id: existing._id },
        {
          $set: { status: "SUBSCRIBED", subscribedAt: new Date(), source },
          $unset: { unsubscribedAt: 1 },
        },
      );
    }
    return { already: existing.status === "SUBSCRIBED" };
  }
  try {
    await NewsletterSubscriberModel.create({ email, unsubscribeToken: token, source });
  } catch (e) {
    if ((e as { code?: number }).code !== 11000) throw e;
  }
  return { already: false };
}

export async function unsubscribe(token: string) {
  await connectToDatabase();
  const r = await NewsletterSubscriberModel.updateOne(
    { unsubscribeToken: token, status: "SUBSCRIBED" },
    { $set: { status: "UNSUBSCRIBED", unsubscribedAt: new Date() } },
  );
  // Same answer for an unknown or already-used link: nothing to learn from probing.
  return { ok: true, changed: r.modifiedCount === 1 };
}

export async function createCampaign(
  input: z.infer<typeof campaignSchema>,
  actorId: string,
) {
  await connectToDatabase();
  const c = await CampaignModel.create({ ...input, createdBy: toObjectId(actorId) });
  return { id: String(c._id) };
}

export async function listCampaigns() {
  await connectToDatabase();
  const [rows, subs] = await Promise.all([
    CampaignModel.find().sort({ createdAt: -1 }).limit(50).lean(),
    NewsletterSubscriberModel.countDocuments({ status: "SUBSCRIBED" }),
  ]);
  return {
    subscribers: subs,
    campaigns: rows.map((c) => ({
      id: String(c._id),
      name: c.name,
      subject: c.subject,
      status: c.status,
      recipientCount: c.recipientCount ?? 0,
      sentAt: c.sentAt,
      createdAt: c.createdAt,
    })),
  };
}

/**
 * Queue a campaign to every subscribed address. The DRAFT -> SENDING flip is atomic, so two
 * clicks can never send it twice, and each message has a per-campaign key as a second guard.
 */
export async function sendCampaign(id: string) {
  await connectToDatabase();
  const c = await CampaignModel.findOneAndUpdate(
    { _id: toObjectId(id), status: "DRAFT" },
    { $set: { status: "SENDING" } },
    { returnDocument: "after" },
  ).lean();
  if (!c) {
    if (!(await CampaignModel.exists({ _id: toObjectId(id) })))
      throw new AppError("NOT_FOUND", "Campaign not found");
    throw new AppError("CONFLICT", "This campaign was already sent");
  }
  let n = 0;
  const cursor = NewsletterSubscriberModel.find({ status: "SUBSCRIBED" }).cursor();
  for await (const s of cursor) {
    const queued = await enqueueEmail({
      template: "CAMPAIGN",
      to: s.email,
      kind: "MARKETING",
      key: `campaign:${id}:${s.email}`,
      payload: {
        subject: c.subject,
        body: c.body,
        ctaLabel: c.ctaLabel,
        ctaUrl: c.ctaUrl,
      },
    });
    if (queued) n++;
  }
  await CampaignModel.updateOne(
    { _id: c._id },
    { $set: { status: "SENT", sentAt: new Date(), recipientCount: n } },
  );
  return { queued: n };
}

export async function campaignDelivery(id: string) {
  await connectToDatabase();
  const rows = await NotificationModel.aggregate<{ _id: string; n: number }>([
    { $match: { key: { $regex: `^campaign:${id}:` } } },
    { $group: { _id: "$status", n: { $sum: 1 } } },
  ]);
  return Object.fromEntries(rows.map((r) => [r._id, r.n]));
}
