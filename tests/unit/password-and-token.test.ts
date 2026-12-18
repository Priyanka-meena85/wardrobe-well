import { beforeAll, describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/modules/auth/password";
import { generateSessionToken, hashSessionToken } from "@/modules/auth/session-token";
import { resetServerEnvCache } from "@/config/env";

beforeAll(() => {
  process.env.AUTH_SECRET = "unit-test-secret-unit-test-secret-1234";
  process.env.MONGODB_URI = "mongodb://localhost:27017/unit";
  resetServerEnvCache();
});

describe("password hashing", () => {
  it("verifies the right password and rejects the wrong one", async () => {
    const hash = await hashPassword("correct horse battery");
    expect(hash).not.toContain("correct horse");
    expect(await verifyPassword("correct horse battery", hash)).toBe(true);
    expect(await verifyPassword("wrong horse battery", hash)).toBe(false);
  });
});

describe("session tokens", () => {
  it("generates unique high-entropy tokens", () => {
    const a = generateSessionToken();
    expect(a).not.toBe(generateSessionToken());
    expect(a.length).toBeGreaterThanOrEqual(43);
  });
  it("hashes deterministically and never equals the token", () => {
    const t = generateSessionToken();
    expect(hashSessionToken(t)).toBe(hashSessionToken(t));
    expect(hashSessionToken(t)).not.toBe(t);
  });
  it("hash depends on AUTH_SECRET", () => {
    const t = "same-token";
    const before = hashSessionToken(t);
    process.env.AUTH_SECRET = "a-different-secret-a-different-secret-99";
    resetServerEnvCache();
    expect(hashSessionToken(t)).not.toBe(before);
  });
});
