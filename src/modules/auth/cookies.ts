import "server-only";
import { cookies, headers } from "next/headers";
import { getServerEnv } from "@/config/env";

/** Proxy cannot import server-only code, so the cookie name lives in a plain constant. */
export { SESSION_COOKIE_NAME } from "./constants";
import { SESSION_COOKIE_NAME } from "./constants";

/** Set Secure on HTTPS deployments while allowing local `next start` over http://localhost. */
export async function shouldUseSecureCookie(): Promise<boolean> {
  const env = getServerEnv();
  if (env.NODE_ENV !== "production") return false;
  const h = await headers();
  const proto = h.get("x-forwarded-proto")?.split(",")[0]?.trim();
  if (proto) return proto === "https";
  const host = h.get("host")?.split(":")[0];
  if (host === "localhost" || host === "127.0.0.1") return false;
  return env.NEXT_PUBLIC_APP_URL.startsWith("https://");
}

export async function setSessionCookie(token: string, expiresAt: Date) {
  const [store, secure] = await Promise.all([cookies(), shouldUseSecureCookie()]);
  store.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function clearSessionCookie() {
  (await cookies()).delete(SESSION_COOKIE_NAME);
}

export async function readSessionCookie(): Promise<string | undefined> {
  return (await cookies()).get(SESSION_COOKIE_NAME)?.value;
}
