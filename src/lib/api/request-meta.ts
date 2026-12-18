import type { SessionMeta } from "@/modules/auth/session.service";

/** IP and user agent for session history. Behind Vercel the first x-forwarded-for hop is the client. */
export function getRequestMeta(request: Request): SessionMeta {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return {
    ipAddress: forwarded || undefined,
    userAgent: request.headers.get("user-agent") ?? undefined,
  };
}
