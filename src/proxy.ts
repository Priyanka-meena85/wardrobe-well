import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE_NAME } from "@/modules/auth/constants";

/**
 * Optimistic gate only: sends visitors without a session cookie to /login
 * before any protected page renders. A cookie's presence proves nothing, so
 * real checks (session lookup, account type, permissions) happen in the Data
 * Access Layer on every protected page and API route.
 */
/** Public even without a session: the dedicated staff/owner sign-in pages. */
const ADMIN_PUBLIC_PATHS = new Set(["/admin/login", "/admin/owner-login"]);

export function proxy(request: NextRequest) {
  if (request.cookies.has(SESSION_COOKIE_NAME)) return NextResponse.next();

  const { pathname, search } = request.nextUrl;
  if (ADMIN_PUBLIC_PATHS.has(pathname)) return NextResponse.next();
  const url = request.nextUrl.clone();
  url.pathname = "/login";
  url.search = `?next=${encodeURIComponent(pathname + search)}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/admin/:path*", "/account/:path*", "/supplier/:path*"],
};
