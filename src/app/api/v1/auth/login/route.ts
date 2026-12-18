import { clientKey, rateLimit } from "@/lib/rate-limit";
import { assertSameOrigin, failure, ok, readJson } from "@/lib/api/response";
import { getRequestMeta } from "@/lib/api/request-meta";
import { safeRedirectPath } from "@/lib/utils";
import { loginWithPassword } from "@/modules/auth/auth.service";
import { setSessionCookie } from "@/modules/auth/cookies";
import { loginSchema } from "@/modules/auth/schemas";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    await rateLimit(`login:${clientKey(request)}`, 20, 900);
    const input = loginSchema.parse(await readJson(request));
    const { user, session } = await loginWithPassword(input, getRequestMeta(request));
    await setSessionCookie(session.token, session.expiresAt);

    const fallback = user.accountType === "STAFF" ? "/admin/dashboard" : "/account";
    return ok(
      {
        user: { id: user._id.toString(), name: user.name, email: user.email },
        redirectTo: safeRedirectPath(input.next, fallback),
      },
      "Signed in",
    );
  } catch (error) {
    return failure(error);
  }
}
