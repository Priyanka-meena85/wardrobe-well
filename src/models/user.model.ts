import { Schema, type InferSchemaType, type Types } from "mongoose";
import { ACCOUNT_TYPES, USER_STATUSES } from "@/modules/auth/permissions";
import { defineModel } from "./helpers";

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 1, maxlength: 120 },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
    },
    /** E.164 format, e.g. +919876543210. Optional until mobile OTP login ships. */
    phone: { type: String, trim: true, match: /^\+[1-9]\d{7,14}$/ },
    emailVerifiedAt: { type: Date },
    phoneVerifiedAt: { type: Date },

    /** bcrypt hash. Never selected unless explicitly requested. */
    passwordHash: { type: String, select: false },
    passwordChangedAt: { type: Date },

    accountType: {
      type: String,
      enum: ACCOUNT_TYPES,
      required: true,
      default: "CUSTOMER",
    },
    status: { type: String, enum: USER_STATUSES, required: true, default: "ACTIVE" },
    /** Staff only. Effective permissions are the union of these roles' permissions. */
    roleIds: { type: [{ type: Schema.Types.ObjectId, ref: "Role" }], default: [] },

    /** Supplier accounts only: the one supplier this login may see and update. */
    supplierId: { type: Schema.Types.ObjectId, ref: "Supplier" },

    blockedAt: { type: Date },
    blockedReason: { type: String, trim: true, maxlength: 500 },

    /** Two-step verification (TOTP). Secrets are AES-GCM encrypted and never selected by default. */
    mfaEnabled: { type: Boolean, default: false },
    mfaSecretEnc: { type: String, select: false },
    mfaPendingEnc: { type: String, select: false },
    /** Keyed hashes of unused single-use recovery codes. */
    mfaRecovery: { type: [String], select: false, default: undefined },
    /** Last accepted TOTP time step: stops the same code being used twice. */
    mfaLastStep: { type: Number, select: false },

    /** Brute-force protection: consecutive failures and temporary lock. */
    failedLoginAttempts: { type: Number, default: 0, min: 0 },
    lockedUntil: { type: Date },
    lastLoginAt: { type: Date },

    /** Saved body measurements for made-to-order stitching. */
    measurements: {
      bust: { type: String, trim: true, maxlength: 30 },
      waist: { type: String, trim: true, maxlength: 30 },
      hips: { type: String, trim: true, maxlength: 30 },
      length: { type: String, trim: true, maxlength: 30 },
      shoulder: { type: String, trim: true, maxlength: 30 },
      note: { type: String, trim: true, maxlength: 300 },
    },
    deletionRequestedAt: { type: Date },

    /** Reward points balance. Earned on delivered orders, 1 point per ₹100 spent. */
    loyaltyPoints: { type: Number, default: 0, min: 0 },
    /** Admin-assigned segment labels (e.g. "VIP", "Wholesale"), for admin filtering only. */
    tags: { type: [String], default: undefined },
  },
  { timestamps: true, collection: "users" },
);

userSchema.index({ email: 1 }, { unique: true });
userSchema.index(
  { phone: 1 },
  { unique: true, partialFilterExpression: { phone: { $type: "string" } } },
);
userSchema.index({ accountType: 1, status: 1, createdAt: -1 });
userSchema.index({ tags: 1 });

export type User = InferSchemaType<typeof userSchema> & { _id: Types.ObjectId };
export const UserModel = defineModel<User>("User", userSchema);
