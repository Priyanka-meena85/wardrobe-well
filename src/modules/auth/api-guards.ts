import "server-only";
import { getServerEnv } from "@/config/env";
import { AppError } from "@/lib/api/errors";
import { connectToDatabase } from "@/lib/db/mongoose";
import { SupplierModel } from "@/models/supplier.model";
import { UserModel } from "@/models/user.model";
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
  if (getServerEnv().REQUIRE_STAFF_MFA === "true" && !user.mfaEnabled) {
    throw new AppError(
      "FORBIDDEN",
      "Turn on two-step verification to use the admin area",
    );
  }
  return user;
}

/**
 * Supplier portal guard. The supplier id comes from the signed-in account, never from the
 * request, so one supplier can never read or change another supplier's data.
 */
export async function requireApiSupplier(): Promise<
  CurrentUser & { supplierId: string }
> {
  const user = await requireApiUser();
  if (user.accountType !== "SUPPLIER") {
    throw new AppError("FORBIDDEN", "You do not have permission to do this");
  }
  await connectToDatabase();
  const doc = await UserModel.findById(user.id, { supplierId: 1 }).lean();
  const supplier = doc?.supplierId
    ? await SupplierModel.findById(doc.supplierId).lean()
    : null;
  if (!supplier || supplier.status !== "ACTIVE") {
    throw new AppError("FORBIDDEN", "Supplier account is not active");
  }
  return { ...user, supplierId: String(supplier._id) };
}
