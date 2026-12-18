import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { Types } from "mongoose";
import { AddressModel, OrderModel, UserModel } from "@/models";
import { isSafePublicUrl } from "@/lib/safe-url";
import { loginWithPassword } from "@/modules/auth/auth.service";
import { MAX_FAILED_LOGINS } from "@/modules/auth/constants";
import {
  base32Decode,
  base32Encode,
  currentStep,
  decryptSecret,
  encryptSecret,
  hotp,
  verifyTotp,
} from "@/modules/auth/mfa";
import { beginMfaSetup, disableMfa, enableMfa } from "@/modules/auth/mfa.service";
import { hashPassword } from "@/modules/auth/password";
import { loginSchema } from "@/modules/auth/schemas";
import { updateAddress } from "@/modules/orders/address.service";
import { getOrderDetailForUser } from "@/modules/orders/order-views";
import { clearCollections, startTestDatabase, stopTestDatabase } from "./db";

beforeAll(startTestDatabase);
afterAll(stopTestDatabase);
beforeEach(clearCollections);

const PW = "Correct-Horse-9";
const meta = {};
async function user(email = "a@x.co") {
  return UserModel.create({
    name: "Asha",
    email,
    passwordHash: await hashPassword(PW),
    accountType: "STAFF",
    status: "ACTIVE",
  });
}
async function enrol(u: { _id: Types.ObjectId }) {
  const { secret } = await beginMfaSetup(String(u._id));
  const { recoveryCodes } = await enableMfa(String(u._id), hotp(secret, currentStep()));
  return { secret, recoveryCodes };
}
const login = (email: string, code?: string) =>
  loginWithPassword({ email, password: PW, code }, meta);

describe("TOTP", () => {
  it("matches the RFC 6238 test vector and base32 round-trips", () => {
    const secret = base32Encode(Buffer.from("12345678901234567890"));
    expect(secret).toBe("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
    expect(hotp(secret, 1)).toBe("287082"); // T=59s
    expect(base32Decode(secret).toString()).toBe("12345678901234567890");
  });
  it("accepts one step of drift, rejects the rest, and rejects malformed codes", () => {
    const secret = base32Encode(Buffer.from("12345678901234567890"));
    const now = 59_000;
    expect(verifyTotp(secret, "287082", now)).toBe(1);
    expect(verifyTotp(secret, "287082", now + 30_000)).toBe(1); // one step late
    expect(verifyTotp(secret, "287082", now + 90_000)).toBeNull();
    for (const bad of ["", "12345", "1234567", "abcdef", "28708 "])
      expect(verifyTotp(secret, bad, now)).toBeNull();
  });
  it("secrets are encrypted at rest and tamper-evident", () => {
    const blob = encryptSecret("JBSWY3DPEHPK3PXP");
    expect(blob).not.toContain("JBSWY3DP");
    expect(decryptSecret(blob)).toBe("JBSWY3DPEHPK3PXP");
    expect(() => decryptSecret(blob.slice(0, -2) + "AA")).toThrow();
  });
});

describe("two-step verification at sign-in", () => {
  it("without MFA, sign-in is unchanged", async () => {
    await user();
    await expect(login("a@x.co")).resolves.toHaveProperty("session");
  });
  it("requires a code, accepts a good one, and refuses to replay it", async () => {
    const u = await user();
    const { secret } = await enrol(u);
    await expect(login("a@x.co")).rejects.toMatchObject({ code: "MFA_REQUIRED" });
    await expect(login("a@x.co", "000000")).rejects.toMatchObject({
      code: "UNAUTHENTICATED",
    });
    // The enrolment code already used this step, so the next valid step is accepted exactly once.
    const next = hotp(secret, currentStep() + 1);
    await expect(login("a@x.co", next)).resolves.toHaveProperty("session");
    await expect(login("a@x.co", next)).rejects.toMatchObject({
      code: "UNAUTHENTICATED",
    });
  });
  it("the stored secret is hidden from normal reads and not plaintext", async () => {
    const u = await user();
    const { secret } = await enrol(u);
    const plain = await UserModel.findById(u._id).lean();
    expect(plain).not.toHaveProperty("mfaSecretEnc");
    const raw = await UserModel.collection.findOne({ _id: u._id });
    expect(JSON.stringify(raw)).not.toContain(secret);
  });
  it("recovery codes work once each", async () => {
    const u = await user();
    const { recoveryCodes } = await enrol(u);
    expect(recoveryCodes).toHaveLength(10);
    await expect(login("a@x.co", recoveryCodes[0]!)).resolves.toHaveProperty("session");
    await expect(login("a@x.co", recoveryCodes[0]!)).rejects.toMatchObject({
      code: "UNAUTHENTICATED",
    });
    await expect(login("a@x.co", recoveryCodes[1]!)).resolves.toHaveProperty("session");
    const stored = await UserModel.collection.findOne({ _id: u._id });
    expect(JSON.stringify(stored)).not.toContain(recoveryCodes[2]!);
  });
  it("guessing codes locks the account like guessing passwords", async () => {
    const u = await user();
    await enrol(u);
    for (let i = 0; i < MAX_FAILED_LOGINS; i++)
      await login("a@x.co", "111111").catch(() => undefined);
    await expect(login("a@x.co", "222222")).rejects.toMatchObject({
      code: "ACCOUNT_LOCKED",
    });
  });
  it("turning it off needs the password and a valid code", async () => {
    const u = await user();
    const { secret } = await enrol(u);
    const id = String(u._id);
    await expect(
      disableMfa(id, "wrong-password", hotp(secret, currentStep() + 1)),
    ).rejects.toMatchObject({ code: "UNAUTHENTICATED" });
    await expect(disableMfa(id, PW, "000000")).rejects.toMatchObject({
      code: "UNAUTHENTICATED",
    });
    await disableMfa(id, PW, hotp(secret, currentStep() + 1));
    expect((await UserModel.findById(u._id).lean())!.mfaEnabled).toBe(false);
    await expect(login("a@x.co")).resolves.toHaveProperty("session");
  });
  it("enrolment needs a real code from the generated secret", async () => {
    const u = await user();
    await beginMfaSetup(String(u._id));
    await expect(enableMfa(String(u._id), "123456")).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    });
    expect((await UserModel.findById(u._id).lean())!.mfaEnabled).toBe(false);
  });
});

describe("injection and object-level access", () => {
  it("operator objects cannot be smuggled in as credentials", () => {
    expect(loginSchema.safeParse({ email: { $ne: "" }, password: "x" }).success).toBe(
      false,
    );
    expect(
      loginSchema.safeParse({ email: "a@x.co", password: { $gt: "" } }).success,
    ).toBe(false);
    expect(
      loginSchema.safeParse({ email: "a@x.co", password: "x", code: { $ne: 1 } }).success,
    ).toBe(false);
  });
  it("one customer cannot read or edit another's order or address", async () => {
    const a = await user("a@x.co");
    const b = await user("b@x.co");
    const v = new Types.ObjectId();
    await OrderModel.create({
      orderNumber: "WW9001",
      userId: a._id,
      status: "CONFIRMED",
      paymentMethod: "ONLINE",
      paymentStatus: "PAID",
      idempotencyKey: "k1",
      shippingAddress: {
        name: "A",
        phone: "+919876543210",
        line1: "x",
        city: "c",
        state: "Rajasthan",
        pincode: "302001",
      },
      items: [
        {
          variantId: v,
          productId: v,
          name: "S",
          sku: "S",
          size: "M",
          color: "R",
          quantity: 1,
          unitPrice: 1,
          mrp: 1,
          discount: 0,
          net: 1,
          taxRateBps: 0,
          taxIncluded: 0,
        },
      ],
      pricing: { total: 1 },
      timeline: [],
    });
    await expect(getOrderDetailForUser(String(b._id), "WW9001")).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    const addr = await AddressModel.create({
      userId: a._id,
      name: "A",
      phone: "+919876543210",
      line1: "x",
      city: "c",
      state: "Rajasthan",
      pincode: "302001",
    });
    await expect(
      updateAddress(String(b._id), String(addr._id), {
        name: "Evil",
        phone: "+919876543210",
        line1: "y",
        city: "c",
        state: "Rajasthan",
        pincode: "302001",
      } as never),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});

describe("SSRF guard", () => {
  it("accepts only public https URLs", () => {
    expect(isSafePublicUrl("https://www.example.com/sale")).toBe(true);
    for (const bad of [
      "http://example.com",
      "javascript:alert(1)",
      "data:text/html,x",
      "file:///etc/passwd",
      "ftp://example.com",
      "https://localhost/x",
      "https://intranet/x",
      "https://127.0.0.1/",
      "https://10.0.0.5/",
      "https://192.168.1.1/",
      "https://172.16.0.1/",
      "https://169.254.169.254/latest/meta-data",
      "https://[::1]/",
      "https://2130706433/",
      "https://0x7f000001/",
      "https://user:pass@example.com/",
      "https://db.internal/",
      "not a url",
    ])
      expect(isSafePublicUrl(bad), bad).toBe(false);
  });
});
