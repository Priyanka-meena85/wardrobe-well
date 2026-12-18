import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { AppError } from "@/lib/api/errors";
import { loginWithPassword, registerCustomer } from "@/modules/auth/auth.service";
import { MAX_FAILED_LOGINS } from "@/modules/auth/constants";
import {
  createSession,
  findActiveSession,
  revokeAllSessionsForUser,
  revokeSessionByToken,
} from "@/modules/auth/session.service";
import { SessionModel, UserModel } from "@/models";
import { clearCollections, startTestDatabase, stopTestDatabase } from "./db";

beforeAll(startTestDatabase);
afterAll(stopTestDatabase);
beforeEach(clearCollections);

const meta = { ipAddress: "203.0.113.9", userAgent: "vitest" };
const creds = { name: "Asha", email: "asha@example.com", password: "a-long-password" };

async function expectCode(promise: Promise<unknown>, code: string) {
  await expect(promise).rejects.toBeInstanceOf(AppError);
  await expect(promise).rejects.toMatchObject({ code });
}

describe("registration", () => {
  it("creates an ACTIVE CUSTOMER with a hashed password and a session", async () => {
    const { user, session } = await registerCustomer(creds, meta);
    expect(user.accountType).toBe("CUSTOMER");
    const stored = await UserModel.findById(user._id).select("+passwordHash").lean();
    expect(stored?.passwordHash).toBeTruthy();
    expect(stored?.passwordHash).not.toContain(creds.password);
    expect(await findActiveSession(session.token)).not.toBeNull();
  });

  it("stores only the token hash, never the raw token", async () => {
    const { session } = await registerCustomer(creds, meta);
    const row = await SessionModel.findOne({}).lean();
    expect(row?.tokenHash).not.toBe(session.token);
    expect(JSON.stringify(row)).not.toContain(session.token);
  });

  it("rejects a duplicate email, including simultaneous sign-ups", async () => {
    await registerCustomer(creds, meta);
    await expectCode(registerCustomer(creds, meta), "CONFLICT");

    const racers = await Promise.allSettled([
      registerCustomer({ ...creds, email: "race@example.com" }, meta),
      registerCustomer({ ...creds, email: "race@example.com" }, meta),
    ]);
    expect(racers.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(await UserModel.countDocuments({ email: "race@example.com" })).toBe(1);
  });
});

describe("login", () => {
  beforeEach(async () => {
    await registerCustomer(creds, meta);
  });

  it("signs in with the right password", async () => {
    const { session } = await loginWithPassword(
      { email: creds.email, password: creds.password },
      meta,
    );
    expect(await findActiveSession(session.token)).not.toBeNull();
  });

  it("gives the same error for wrong password and unknown email (no enumeration)", async () => {
    const wrong = await loginWithPassword(
      { email: creds.email, password: "nope-nope-nope" },
      meta,
    ).catch((e) => e);
    const unknown = await loginWithPassword(
      { email: "ghost@example.com", password: "nope-nope-nope" },
      meta,
    ).catch((e) => e);
    expect(wrong.message).toBe(unknown.message);
    expect(wrong.code).toBe(unknown.code);
  });

  it("locks the account after repeated failures, even for the right password", async () => {
    for (let i = 0; i < MAX_FAILED_LOGINS; i++) {
      await loginWithPassword(
        { email: creds.email, password: "bad-password-1" },
        meta,
      ).catch(() => {});
    }
    await expectCode(
      loginWithPassword({ email: creds.email, password: creds.password }, meta),
      "ACCOUNT_LOCKED",
    );
  });

  it("resets the failure counter after a successful login", async () => {
    await loginWithPassword(
      { email: creds.email, password: "bad-password-1" },
      meta,
    ).catch(() => {});
    await loginWithPassword({ email: creds.email, password: creds.password }, meta);
    const u = await UserModel.findOne({ email: creds.email }).lean();
    expect(u?.failedLoginAttempts).toBe(0);
  });

  it("refuses blocked accounts only after the password is proven", async () => {
    await UserModel.updateOne({ email: creds.email }, { status: "BLOCKED" });
    await expectCode(
      loginWithPassword({ email: creds.email, password: creds.password }, meta),
      "ACCOUNT_BLOCKED",
    );
    await expectCode(
      loginWithPassword({ email: creds.email, password: "wrong-wrong-1" }, meta),
      "UNAUTHENTICATED",
    );
  });
});

describe("sessions", () => {
  it("rejects revoked, expired and unknown tokens", async () => {
    const { user } = await registerCustomer(creds, meta);
    const a = await createSession(user._id, meta);
    await revokeSessionByToken(a.token);
    expect(await findActiveSession(a.token)).toBeNull();

    const b = await createSession(user._id, meta);
    await SessionModel.updateOne({}, {}); // no-op guard
    await SessionModel.updateMany(
      { tokenHash: { $exists: true } },
      { $set: { expiresAt: new Date(Date.now() - 1000) } },
    );
    expect(await findActiveSession(b.token)).toBeNull();

    expect(await findActiveSession("not-a-real-token")).toBeNull();
  });

  it("revokes every session for a user (block / sign out everywhere)", async () => {
    const { user } = await registerCustomer(creds, meta);
    const s1 = await createSession(user._id, meta);
    const s2 = await createSession(user._id, meta);
    await revokeAllSessionsForUser(user._id);
    expect(await findActiveSession(s1.token)).toBeNull();
    expect(await findActiveSession(s2.token)).toBeNull();
  });
});
