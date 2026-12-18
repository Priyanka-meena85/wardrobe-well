import "server-only";
import { connectToDatabase } from "@/lib/db/mongoose";
import { AuditLogModel } from "@/models";
import type { CurrentUser } from "@/modules/auth/dal";

export type AuditInput = {
  actor?: Pick<CurrentUser, "id" | "email"> | null;
  action: string;
  entityType: string;
  entityId?: string;
  summary?: string;
  meta?: Record<string, unknown>;
};

/**
 * Record a sensitive action. A failure to write the log is reported but never blocks
 * the action itself (the action already happened and must not look as if it failed).
 */
export async function recordAudit(i: AuditInput) {
  try {
    await connectToDatabase();
    await AuditLogModel.create({
      actorId: i.actor?.id,
      actorEmail: i.actor?.email,
      action: i.action,
      entityType: i.entityType,
      entityId: i.entityId,
      summary: i.summary,
      meta: i.meta,
    });
  } catch (e) {
    console.error(
      "[audit] could not record",
      i.action,
      e instanceof Error ? e.message : e,
    );
  }
}

export async function listAudit(q: {
  entityType?: string;
  actor?: string;
  action?: string;
  page?: number;
}) {
  await connectToDatabase();
  const page = q.page ?? 1;
  const PAGE = 50;
  const filter: Record<string, unknown> = {};
  if (q.entityType) filter.entityType = q.entityType;
  if (q.action) filter.action = q.action;
  if (q.actor) filter.actorEmail = q.actor.toLowerCase();
  const [rows, total] = await Promise.all([
    AuditLogModel.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * PAGE)
      .limit(PAGE)
      .lean(),
    AuditLogModel.countDocuments(filter),
  ]);
  return {
    total,
    page,
    pageSize: PAGE,
    items: rows.map((r) => ({
      id: String(r._id),
      at: r.createdAt,
      actorEmail: r.actorEmail ?? "system",
      action: r.action,
      entityType: r.entityType,
      entityId: r.entityId,
      summary: r.summary,
    })),
  };
}
