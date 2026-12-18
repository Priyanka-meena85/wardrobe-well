import "server-only";
import { cookies } from "next/headers";
import { getServerEnv } from "@/config/env";

/** Proxy cannot import server-only code, so the cookie name lives in a plain constant. */
export { SESSION_COOKIE_NAME } from "./constants";
import { SESSION_COOKIE_NAME } from "./constants";

export async function setSessionCookie(token: string, expiresAt: Date) {
  const store = await cookies();
  store.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: getServerEnv().NODE_ENV === "production",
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
