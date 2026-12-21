import "server-only";
import { cookies } from "next/headers";
import { randomBytes } from "node:crypto";
import { connectToDatabase } from "@/lib/db/mongoose";
import { CartModel } from "@/models";
import { shouldUseSecureCookie } from "@/modules/auth/cookies";
import { getCurrentUser } from "@/modules/auth/dal";
import { hashSessionToken } from "@/modules/auth/session-token";
import { toObjectId } from "@/modules/catalogue/catalogue.service";
import {
  GUEST_CART_COOKIE,
  GUEST_CART_DAYS,
  mergeInto,
  type CartOwner,
} from "./cart.service";

export type { CartOwner };

/**
 * Works out whose cart this request is for. A signed-in user always gets their own cart;
 * a leftover guest cart is merged into it once, then the guest cookie is removed.
 * `create` is only true for writes, so browsing never sets a cookie.
 */
export async function resolveCartOwner(create: boolean): Promise<CartOwner | null> {
  const jar = await cookies();
  const raw = jar.get(GUEST_CART_COOKIE)?.value;
  const user = await getCurrentUser();

  if (user) {
    if (raw) {
      try {
        await connectToDatabase();
        await mergeGuestIntoUser(hashSessionToken(raw), user.id);
        jar.delete(GUEST_CART_COOKIE);
      } catch (error) {
        // Best-effort: a merge failure must never block the user from seeing their own cart.
        // The guest cookie is left in place so the merge can be retried on the next request.
        console.error("[cart] guest-cart merge failed", error);
      }
    }
    return { userId: user.id };
  }
  if (raw) return { guestHash: hashSessionToken(raw) };
  if (!create) return null;

  const token = randomBytes(32).toString("base64url");
  jar.set(GUEST_CART_COOKIE, token, {
    httpOnly: true,
    secure: await shouldUseSecureCookie(),
    sameSite: "lax",
    path: "/",
    maxAge: GUEST_CART_DAYS * 86_400,
  });
  return { guestHash: hashSessionToken(token) };
}

async function mergeGuestIntoUser(guestHash: string, userId: string) {
  const guest = await CartModel.findOne({ guestTokenHash: guestHash }).lean();
  if (!guest) return;
  await mergeInto(toObjectId(userId), guest);
}
