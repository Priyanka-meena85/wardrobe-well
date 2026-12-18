import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { getServerEnv } from "@/config/env";

/** Opaque 256-bit session token handed to the browser. */
export function generateSessionToken(): string {
  return randomBytes(32).toString("base64url");
}

/** Keyed hash stored in MongoDB. Without AUTH_SECRET a database leak yields no usable tokens. */
export function hashSessionToken(token: string): string {
  return createHmac("sha256", getServerEnv().AUTH_SECRET).update(token).digest("hex");
}

export function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}
