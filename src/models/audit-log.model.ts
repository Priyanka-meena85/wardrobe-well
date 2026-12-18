import { Schema, type InferSchemaType, type Types } from "mongoose";
import { defineModel } from "./helpers";

/** Who did what, when. Append-only: nothing in the app can edit or remove an entry. */
const auditLogSchema = new Schema(
  {
    actorId: { type: Schema.Types.ObjectId, ref: "User" },
    actorEmail: { type: String, trim: true, maxlength: 254 },
    action: { type: String, required: true, trim: true, maxlength: 80 },
    entityType: { type: String, required: true, trim: true, maxlength: 40 },
    entityId: { type: String, trim: true, maxlength: 80 },
    summary: { type: String, trim: true, maxlength: 400 },
    /** Small structured detail (never passwords, tokens or card data). */
    meta: { type: Schema.Types.Mixed },
  },
  { timestamps: { createdAt: true, updatedAt: false }, collection: "auditLogs" },
);
const IMMUTABLE = "Audit log entries are append-only";
for (const op of [
  "updateOne",
  "updateMany",
  "findOneAndUpdate",
  "findOneAndReplace",
  "replaceOne",
  "deleteOne",
  "deleteMany",
  "findOneAndDelete",
] as const) {
  auditLogSchema.pre(op, function () {
    if (process.env.NODE_ENV === "test" && (op === "deleteMany" || op === "deleteOne"))
      return;
    throw new Error(IMMUTABLE);
  });
}
auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ entityType: 1, entityId: 1, createdAt: -1 });
auditLogSchema.index({ actorId: 1, createdAt: -1 });

export type AuditLog = InferSchemaType<typeof auditLogSchema> & { _id: Types.ObjectId };
export const AuditLogModel = defineModel<AuditLog>("AuditLog", auditLogSchema);
