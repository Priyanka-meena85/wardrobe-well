import { describe, expect, it } from "vitest";
import { loginSchema, registerSchema } from "@/modules/auth/schemas";

describe("auth schemas", () => {
  it("normalises email to lowercase and trims", () => {
    const r = registerSchema.parse({
      name: " Asha ",
      email: "  Asha@Example.COM ",
      password: "a-long-password",
    });
    expect(r.email).toBe("asha@example.com");
    expect(r.name).toBe("Asha");
  });
  it("enforces password length bounds on registration", () => {
    expect(
      registerSchema.safeParse({ name: "A", email: "a@b.co", password: "short" }).success,
    ).toBe(false);
    expect(
      registerSchema.safeParse({ name: "A", email: "a@b.co", password: "x".repeat(73) })
        .success,
    ).toBe(false);
  });
  it("does not apply the strength rule at login", () => {
    expect(loginSchema.safeParse({ email: "a@b.co", password: "x" }).success).toBe(true);
  });
  it("rejects invalid emails", () => {
    expect(loginSchema.safeParse({ email: "nope", password: "x" }).success).toBe(false);
  });
});
