import "server-only";
import type { Types } from "mongoose";
import { AppError } from "@/lib/api/errors";
import { connectToDatabase } from "@/lib/db/mongoose";
import { RoleModel } from "@/models/role.model";
import { UserModel } from "@/models/user.model";
import { checkSecondFactor } from "./mfa.service";
import { LOCK_MINUTES, MAX_FAILED_LOGINS } from "./constants";
import { hasPermission, WILDCARD_PERMISSION } from "./permissions";
import { DUMMY_HASH, hashPassword, verifyPassword } from "./password";
import type { LoginInput, RegisterInput } from "./schemas";
import { createSession, type SessionMeta } from "./session.service";

/** Public customer registration. Staff and supplier accounts are created by invitation only. */
export async function registerCustomer(input: RegisterInput, meta: SessionMeta) {
  await connectToDatabase();

  const existing = await UserModel.exists({ email: input.email });
  if (existing) {
    throw new AppError("CONFLICT", "An account with this email already exists");
  }

  const passwordHash = await hashPassword(input.password);
  let user;
  try {
    user = await UserModel.create({
      name: input.name,
      email: input.email,
      passwordHash,
      passwordChangedAt: new Date(),
      accountType: "CUSTOMER",
      status: "ACTIVE",
    });
  } catch (error) {
    // Two simultaneous sign-ups: the unique index is the real guard.
    if ((error as { code?: number }).code === 11000) {
      throw new AppError("CONFLICT", "An account with this email already exists");
    }
    throw error;
  }

  const session = await createSession(user._id, meta);
  return { user, session };
}

export async function loginWithPassword(input: LoginInput, meta: SessionMeta) {
  await connectToDatabase();

  const user = await UserModel.findOne({ email: input.email }).select(
    "+passwordHash +mfaSecretEnc +mfaRecovery",
  );

  if (!user?.passwordHash) {
    await verifyPassword(input.password, DUMMY_HASH);
    throw new AppError("UNAUTHENTICATED", "Incorrect email or password");
  }

  if (user.lockedUntil && user.lockedUntil > new Date()) {
    throw new AppError("ACCOUNT_LOCKED", "Too many failed attempts. Try again later.");
  }

  const passwordOk = await verifyPassword(input.password, user.passwordHash);
  if (!passwordOk) {
    const attempts = (user.failedLoginAttempts ?? 0) + 1;
    const lock = attempts >= MAX_FAILED_LOGINS;
    await UserModel.updateOne(
      { _id: user._id },
      {
        $set: {
          failedLoginAttempts: lock ? 0 : attempts,
          ...(lock ? { lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000) } : {}),
        },
      },
    );
    throw new AppError("UNAUTHENTICATED", "Incorrect email or password");
  }

  // Credentials are right; only now reveal account state.
  if (user.status === "BLOCKED") {
    throw new AppError(
      "ACCOUNT_BLOCKED",
      "This account has been blocked. Contact support.",
    );
  }
  if (user.status !== "ACTIVE") {
    throw new AppError("UNAUTHENTICATED", "Incorrect email or password");
  }

  if (input.portal === "staff" || input.portal === "owner") {
    const permissions = await resolveStaffPermissions(user);
    if (user.accountType !== "STAFF" || !hasPermission(permissions, "admin.access")) {
      throw new AppError("FORBIDDEN", "This sign-in is for staff accounts only");
    }
    if (input.portal === "owner" && !permissions.includes(WILDCARD_PERMISSION)) {
      throw new AppError("FORBIDDEN", "This sign-in is for owner accounts only");
    }
  }

  if (user.mfaEnabled) {
    if (!input.code) {
      throw new AppError("MFA_REQUIRED", "Enter the code from your authenticator app");
    }
    if (!(await checkSecondFactor(user, input.code))) {
      // A wrong second factor counts toward the same lockout as a wrong password.
      const attempts = (user.failedLoginAttempts ?? 0) + 1;
      const lock = attempts >= MAX_FAILED_LOGINS;
      await UserModel.updateOne(
        { _id: user._id },
        {
          $set: {
            failedLoginAttempts: lock ? 0 : attempts,
            ...(lock
              ? { lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000) }
              : {}),
          },
        },
      );
      throw new AppError("UNAUTHENTICATED", "Incorrect authentication code");
    }
  }

  await UserModel.updateOne(
    { _id: user._id },
    {
      $set: { failedLoginAttempts: 0, lastLoginAt: new Date() },
      $unset: { lockedUntil: "" },
    },
  );

  const session = await createSession(user._id, meta);
  return { user, session };
}

/** Union of a staff user's role permissions. Empty for non-staff accounts. */
async function resolveStaffPermissions(user: {
  roleIds: Types.ObjectId[];
}): Promise<string[]> {
  if (user.roleIds.length === 0) return [];
  const roles = await RoleModel.find({ _id: { $in: user.roleIds } }).lean();
  return [...new Set(roles.flatMap((r) => r.permissions))];
}
