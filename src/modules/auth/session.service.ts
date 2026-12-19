import "server-only";
import { Types } from "mongoose";
import { connection } from "next/server";
import { getServerEnv } from "@/config/env";
import { connectToDatabase } from "@/lib/db/mongoose";
import { SessionModel } from "@/models/session.model";
import { generateSessionToken, hashSessionToken } from "./session-token";

export type SessionMeta = { ipAddress?: string; userAgent?: string };

/** Don't write lastSeenAt on every request; once a few minutes is enough for "active sessions". */
const TOUCH_INTERVAL_MS = 5 * 60 * 1000;

export async function createSession(
  userId: Types.ObjectId | string,
  meta: SessionMeta = {},
) {
  await connectToDatabase();
  const token = generateSessionToken();
  const expiresAt = new Date(
    Date.now() + getServerEnv().AUTH_SESSION_DAYS * 24 * 60 * 60 * 1000,
  );
  await SessionModel.create({
    userId,
    tokenHash: hashSessionToken(token),
    expiresAt,
    ipAddress: meta.ipAddress?.slice(0, 64),
    userAgent: meta.userAgent?.slice(0, 512),
  });
  return { token, expiresAt };
}

/** Returns the live session for a raw token, or null if unknown, revoked or expired. */
export async function findActiveSession(token: string) {
  await connection();
  await connectToDatabase();
  const session = await SessionModel.findOne({
    tokenHash: hashSessionToken(token),
    revokedAt: { $exists: false },
    expiresAt: { $gt: new Date() },
  }).lean();
  if (!session) return null;

  if (Date.now() - session.lastSeenAt.getTime() > TOUCH_INTERVAL_MS) {
    await SessionModel.updateOne(
      { _id: session._id },
      { $set: { lastSeenAt: new Date() } },
    );
  }
  return session;
}

export async function revokeSessionByToken(token: string) {
  await connectToDatabase();
  await SessionModel.updateOne(
    { tokenHash: hashSessionToken(token), revokedAt: { $exists: false } },
    { $set: { revokedAt: new Date() } },
  );
}

/** Used on block, password reset, or "sign out everywhere". */
export async function revokeAllSessionsForUser(userId: Types.ObjectId | string) {
  await connectToDatabase();
  await SessionModel.updateMany(
    { userId, revokedAt: { $exists: false } },
    { $set: { revokedAt: new Date() } },
  );
}
