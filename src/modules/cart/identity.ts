import "server-only";
import { cookies } from "next/headers";
import { randomBytes } from "node:crypto";
import { getServerEnv } from "@/config/env";
import { connectToDatabase } from "@/lib/db/mongoose";
import { CartModel } from "@/models";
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
      await connectToDatabase();
      await mergeGuestIntoUser(hashSessionToken(raw), user.id);
      jar.delete(GUEST_CART_COOKIE);
    }
    return { userId: user.id };
  }
  if (raw) return { guestHash: hashSessionToken(raw) };
  if (!create) return null;

  const token = randomBytes(32).toString("base64url");
  jar.set(GUEST_CART_COOKIE, token, {
    httpOnly: true,
    secure: getServerEnv().NODE_ENV === "production",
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
