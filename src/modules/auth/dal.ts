import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { getServerEnv } from "@/config/env";
import { connectToDatabase } from "@/lib/db/mongoose";
import { RoleModel } from "@/models/role.model";
import { UserModel } from "@/models/user.model";
import { readSessionCookie } from "./cookies";
import { hasPermission, type AccountType, type Permission } from "./permissions";
import { findActiveSession } from "./session.service";

/** The narrow shape handed to components. Never includes hashes or lock state. */
export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  accountType: AccountType;
  permissions: string[];
  mfaEnabled?: boolean;
};

/**
 * Data Access Layer: the single place that turns a cookie into a trusted user.
 * Every protected page, layout, route handler and server action must go through
 * here. Proxy only does a cheap redirect and is NOT a security boundary.
 * `cache` dedupes the lookup within one request.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  await connection();
  const token = await readSessionCookie();
  if (!token) return null;

  const session = await findActiveSession(token);
  if (!session) return null;

  await connectToDatabase();
  const user = await UserModel.findById(session.userId).lean();
  if (!user || user.status !== "ACTIVE") return null;

  let permissions: string[] = [];
  if (user.accountType === "STAFF" && user.roleIds.length > 0) {
    const roles = await RoleModel.find({ _id: { $in: user.roleIds } }).lean();
    permissions = [...new Set(roles.flatMap((r) => r.permissions))];
  }

  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    accountType: user.accountType,
    permissions,
    mfaEnabled: !!user.mfaEnabled,
  };
});

function loginUrl(next?: string) {
  return next ? `/login?next=${encodeURIComponent(next)}` : "/login";
}

/** For pages that need any signed-in user. */
export async function requireUser(next?: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(loginUrl(next));
  return user;
}

/** For /admin: signed-in STAFF holding admin.access plus any extra permission. */
export async function requireStaff(
  required: Permission | readonly Permission[] = "admin.access",
  next?: string,
): Promise<CurrentUser> {
  const user = await requireUser(next);
  const needed = (Array.isArray(required) ? required : [required]) as Permission[];
  if (
    user.accountType !== "STAFF" ||
    !hasPermission(user.permissions, ["admin.access", ...needed])
  ) {
    // 404 rather than 403 so the admin surface is not advertised to customers.
    notFound();
  }
  if (getServerEnv().REQUIRE_STAFF_MFA === "true" && !user.mfaEnabled) {
    redirect("/account/security?required=1");
  }
  return user;
}

/** For /supplier. Supplier data scoping (supplierId ownership) arrives in Milestone 7. */
export async function requireSupplier(next?: string): Promise<CurrentUser> {
  const user = await requireUser(next);
  if (user.accountType !== "SUPPLIER") notFound();
  return user;
}
