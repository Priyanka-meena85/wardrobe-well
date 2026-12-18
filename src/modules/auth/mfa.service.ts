import "server-only";
import type { Types } from "mongoose";
import { AppError } from "@/lib/api/errors";
import { connectToDatabase } from "@/lib/db/mongoose";
import { UserModel } from "@/models/user.model";
import { toObjectId } from "@/modules/catalogue/catalogue.service";
import { verifyPassword } from "./password";
import { revokeAllSessionsForUser } from "./session.service";
import {
  decryptSecret,
  encryptSecret,
  hashRecovery,
  newRecoveryCodes,
  newSecret,
  otpauthUri,
  verifyTotp,
} from "./mfa";

/** Start enrolment: a fresh secret is stored (encrypted) as pending until a valid code proves the app works. */
export async function beginMfaSetup(userId: string) {
  await connectToDatabase();
  const user = await UserModel.findById(toObjectId(userId)).lean();
  if (!user) throw new AppError("NOT_FOUND", "Account not found");
  if (user.mfaEnabled)
    throw new AppError("CONFLICT", "Two-step verification is already on");
  const secret = newSecret();
  await UserModel.updateOne(
    { _id: user._id },
    { $set: { mfaPendingEnc: encryptSecret(secret) } },
  );
  return { secret, otpauthUri: otpauthUri(secret, user.email) };
}

export async function enableMfa(userId: string, code: string) {
  await connectToDatabase();
  const user = await UserModel.findById(toObjectId(userId))
    .select("+mfaPendingEnc")
    .lean();
  if (!user?.mfaPendingEnc) throw new AppError("CONFLICT", "Start setup first");
  if (user.mfaEnabled)
    throw new AppError("CONFLICT", "Two-step verification is already on");
  const secret = decryptSecret(user.mfaPendingEnc);
  const step = verifyTotp(secret, code);
  if (step === null)
    throw new AppError(
      "VALIDATION_ERROR",
      "That code is not right. Check the time on your phone and try again.",
    );
  const { codes, hashes } = newRecoveryCodes();
  const r = await UserModel.updateOne(
    { _id: user._id, mfaEnabled: { $ne: true } },
    {
      $set: {
        mfaEnabled: true,
        mfaSecretEnc: encryptSecret(secret),
        mfaRecovery: hashes,
        mfaLastStep: step,
      },
      $unset: { mfaPendingEnc: "" },
    },
  );
  if (r.modifiedCount !== 1)
    throw new AppError("CONFLICT", "Two-step verification is already on");
  // Other signed-in devices must now prove the second factor too.
  return { recoveryCodes: codes };
}

/** Turning it off needs the password AND a current code, so a stolen session alone cannot downgrade the account. */
export async function disableMfa(userId: string, password: string, code: string) {
  await connectToDatabase();
  const user = await UserModel.findById(toObjectId(userId))
    .select("+passwordHash +mfaSecretEnc +mfaRecovery")
    .lean();
  if (!user?.mfaEnabled)
    throw new AppError("CONFLICT", "Two-step verification is not on");
  if (!user.passwordHash || !(await verifyPassword(password, user.passwordHash))) {
    throw new AppError("UNAUTHENTICATED", "Incorrect password");
  }
  if (!(await checkSecondFactor(user, code)))
    throw new AppError("UNAUTHENTICATED", "Incorrect authentication code");
  await UserModel.updateOne(
    { _id: user._id },
    {
      $set: { mfaEnabled: false },
      $unset: { mfaSecretEnc: "", mfaPendingEnc: "", mfaRecovery: "", mfaLastStep: "" },
    },
  );
  await revokeAllSessionsForUser(String(user._id));
}

type MfaUser = {
  _id: Types.ObjectId;
  mfaSecretEnc?: string | null;
  mfaRecovery?: string[] | null;
  mfaLastStep?: number | null;
};

/**
 * Checks an authenticator code or a recovery code. Both are single use: a code is refused if its
 * time step was already used (replay), and a recovery code is removed by one atomic update.
 */
export async function checkSecondFactor(user: MfaUser, raw: string): Promise<boolean> {
  const code = raw.trim();
  if (/^\d{6}$/.test(code) && user.mfaSecretEnc) {
    const step = verifyTotp(decryptSecret(user.mfaSecretEnc), code);
    if (step === null) return false;
    const r = await UserModel.updateOne(
      {
        _id: user._id,
        $or: [{ mfaLastStep: { $lt: step } }, { mfaLastStep: { $exists: false } }],
      },
      { $set: { mfaLastStep: step } },
    );
    return r.modifiedCount === 1;
  }
  const h = hashRecovery(code);
  if (!/^[a-z0-9-]{8,16}$/i.test(code)) return false;
  const r = await UserModel.updateOne(
    { _id: user._id, mfaRecovery: h },
    { $pull: { mfaRecovery: h } },
  );
  return r.modifiedCount === 1;
}
