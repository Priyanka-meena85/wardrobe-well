import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE_NAME } from "@/modules/auth/constants";

/**
 * Optimistic gate only: sends visitors without a session cookie to /login
 * before any protected page renders. A cookie's presence proves nothing, so
 * real checks (session lookup, account type, permissions) happen in the Data
 * Access Layer on every protected page and API route.
 */
export function proxy(request: NextRequest) {
  if (request.cookies.has(SESSION_COOKIE_NAME)) return NextResponse.next();

  const { pathname, search } = request.nextUrl;
  const url = request.nextUrl.clone();
  url.pathname = "/login";
  url.search = `?next=${encodeURIComponent(pathname + search)}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/admin/:path*", "/account/:path*", "/supplier/:path*"],
};
