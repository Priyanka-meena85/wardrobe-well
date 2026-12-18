import { assertSameOrigin, failure, ok } from "@/lib/api/response";
import { clearSessionCookie, readSessionCookie } from "@/modules/auth/cookies";
import { revokeSessionByToken } from "@/modules/auth/session.service";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const token = await readSessionCookie();
    if (token) await revokeSessionByToken(token);
    await clearSessionCookie();
    return ok(null, "Signed out");
  } catch (error) {
    return failure(error);
  }
}
