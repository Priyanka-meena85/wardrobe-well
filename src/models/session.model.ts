import { Schema, type InferSchemaType, type Types } from "mongoose";
import { defineModel } from "./helpers";

/**
 * Server-side sessions. The browser holds an opaque random token; only its
 * HMAC-SHA256 hash is stored, so a database leak does not expose live sessions.
 * Revoked and expired rows double as login history until the TTL removes them.
 */
const sessionSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    tokenHash: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    lastSeenAt: { type: Date, required: true, default: () => new Date() },
    revokedAt: { type: Date },
    ipAddress: { type: String, maxlength: 64 },
    userAgent: { type: String, maxlength: 512 },
  },
  { timestamps: true, collection: "sessions" },
);

sessionSchema.index({ tokenHash: 1 }, { unique: true });
sessionSchema.index({ userId: 1, createdAt: -1 });
// Keep expired sessions for 30 days as login history, then let MongoDB delete them.
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 30 });

export type Session = InferSchemaType<typeof sessionSchema> & { _id: Types.ObjectId };
export const SessionModel = defineModel<Session>("Session", sessionSchema);
