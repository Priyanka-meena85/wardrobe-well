import { clientKey, rateLimit } from "@/lib/rate-limit";
import { assertSameOrigin, created, failure, readJson } from "@/lib/api/response";
import { getRequestMeta } from "@/lib/api/request-meta";
import { registerCustomer } from "@/modules/auth/auth.service";
import { setSessionCookie } from "@/modules/auth/cookies";
import { registerSchema } from "@/modules/auth/schemas";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    await rateLimit(`register:${clientKey(request)}`, 10, 900);
    const input = registerSchema.parse(await readJson(request));
    const { user, session } = await registerCustomer(input, getRequestMeta(request));
    await setSessionCookie(session.token, session.expiresAt);
    return created(
      { user: { id: user._id.toString(), name: user.name, email: user.email } },
      "Account created",
    );
  } catch (error) {
    return failure(error);
  }
}
