import "server-only";
import { AppError } from "@/lib/api/errors";
import { getCurrentUser, type CurrentUser } from "./dal";
import { hasPermission, type Permission } from "./permissions";

/** Route-handler equivalents of the page guards: throw AppError instead of redirecting. */
export async function requireApiUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) throw new AppError("UNAUTHENTICATED", "Sign in to continue");
  return user;
}

export async function requireApiStaff(
  required: Permission | readonly Permission[] = "admin.access",
): Promise<CurrentUser> {
  const user = await requireApiUser();
  const needed = (Array.isArray(required) ? required : [required]) as Permission[];
  if (
    user.accountType !== "STAFF" ||
    !hasPermission(user.permissions, ["admin.access", ...needed])
  ) {
    throw new AppError("FORBIDDEN", "You do not have permission to do this");
  }
  return user;
}
