import "server-only";
import type { Types } from "mongoose";
import { z } from "zod";
import { AppError } from "@/lib/api/errors";
import { connectToDatabase } from "@/lib/db/mongoose";
import { OrderModel, RoleModel, UserModel, type Role } from "@/models";
import { toObjectId } from "@/modules/catalogue/catalogue.service";
import type { CurrentUser } from "@/modules/auth/dal";
import { hashPassword } from "@/modules/auth/password";
import { emailSchema, passwordSchema } from "@/modules/auth/schemas";
import { PERMISSIONS, WILDCARD_PERMISSION } from "@/modules/auth/permissions";
import { revokeAllSessionsForUser } from "@/modules/auth/session.service";

type Actor = Pick<CurrentUser, "id" | "permissions">;
const isSuper = (a: Actor) => a.permissions.includes(WILDCARD_PERMISSION);

/** You can only hand out what you hold yourself. Only a super admin can hand out everything. */
function assertCanGrant(actor: Actor, perms: readonly string[]) {
  if (isSuper(actor)) return;
  const bad = perms.filter(
    (p) => p === WILDCARD_PERMISSION || !actor.permissions.includes(p),
  );
  if (bad.length > 0)
    throw new AppError("FORBIDDEN", "You cannot grant permissions you do not have", {
      permissions: bad,
    });
}

const objectId = z.string().regex(/^[a-f0-9]{24}$/i, "Invalid id");
export const roleInputSchema = z.object({
  key: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z][a-z0-9_]{1,48}$/, "Use lowercase letters, numbers and underscores"),
  label: z.string().trim().min(2).max(80),
  description: z.string().trim().max(300).optional(),
  permissions: z.array(z.enum(PERMISSIONS)).max(PERMISSIONS.length),
});
export const staffCreateSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: emailSchema,
  password: passwordSchema,
  roleIds: z.array(objectId).min(1).max(5),
});
export const staffUpdateSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  roleIds: z.array(objectId).min(1).max(5).optional(),
  status: z.enum(["ACTIVE", "BLOCKED"]).optional(),
  reason: z.string().trim().max(300).optional(),
});

/* ---------- roles ---------- */
const roleView = (r: Role) => ({
  id: String(r._id),
  key: r.key,
  label: r.label,
  description: r.description,
  permissions: r.permissions as string[],
  isSystem: !!r.isSystem,
});

export async function listRoles() {
  await connectToDatabase();
  return (await RoleModel.find().sort({ isSystem: -1, label: 1 }).lean()).map(roleView);
}

export async function createRole(actor: Actor, input: z.infer<typeof roleInputSchema>) {
  await connectToDatabase();
  assertCanGrant(actor, input.permissions);
  try {
    const doc = await RoleModel.create({ ...input, isSystem: false });
    return roleView(doc.toObject());
  } catch (e) {
    if ((e as { code?: number }).code === 11000)
      throw new AppError("CONFLICT", "A role with that key already exists");
    throw e;
  }
}

export async function updateRole(
  actor: Actor,
  id: string,
  input: Omit<z.infer<typeof roleInputSchema>, "key">,
) {
  await connectToDatabase();
  const role = await RoleModel.findById(toObjectId(id)).lean();
  if (!role) throw new AppError("NOT_FOUND", "Role not found");
  if (role.isSystem)
    throw new AppError(
      "CONFLICT",
      "Built-in roles cannot be changed. Create a custom role instead",
    );
  // Editing a role that holds more than you do would be a back door.
  assertCanGrant(actor, role.permissions as string[]);
  assertCanGrant(actor, input.permissions);
  const r = await RoleModel.findOneAndUpdate(
    { _id: role._id, isSystem: { $ne: true } },
    {
      $set: {
        label: input.label,
        description: input.description,
        permissions: input.permissions,
      },
    },
    { returnDocument: "after" },
  ).lean();
  return roleView(r!);
}

export async function deleteRole(actor: Actor, id: string) {
  await connectToDatabase();
  const role = await RoleModel.findById(toObjectId(id)).lean();
  if (!role) throw new AppError("NOT_FOUND", "Role not found");
  if (role.isSystem) throw new AppError("CONFLICT", "Built-in roles cannot be deleted");
  assertCanGrant(actor, role.permissions as string[]);
  if ((await UserModel.countDocuments({ roleIds: role._id })) > 0) {
    throw new AppError(
      "CONFLICT",
      "This role is still assigned to staff. Reassign them first",
    );
  }
  await RoleModel.deleteOne({ _id: role._id });
}

/* ---------- staff ---------- */
async function permissionsOf(roleIds: Types.ObjectId[]): Promise<string[]> {
  const roles = await RoleModel.find({ _id: { $in: roleIds } }).lean();
  return [...new Set(roles.flatMap((r) => r.permissions as string[]))];
}

export async function listStaff() {
  await connectToDatabase();
  const [users, roles] = await Promise.all([
    UserModel.find({ accountType: "STAFF" }).sort({ createdAt: 1 }).lean(),
    RoleModel.find().lean(),
  ]);
  const label = new Map(roles.map((r) => [String(r._id), r.label]));
  return users.map((u) => ({
    id: String(u._id),
    name: u.name,
    email: u.email,
    status: u.status,
    lastLoginAt: u.lastLoginAt,
    roleIds: u.roleIds.map(String),
    roles: u.roleIds.map((r) => label.get(String(r)) ?? "?"),
  }));
}

async function assertRolesGrantable(actor: Actor, roleIds: string[]) {
  const ids = roleIds.map(toObjectId);
  const roles = await RoleModel.find({ _id: { $in: ids } }).lean();
  if (roles.length !== new Set(roleIds).size)
    throw new AppError("VALIDATION_ERROR", "One of the roles does not exist");
  assertCanGrant(
    actor,
    roles.flatMap((r) => r.permissions as string[]),
  );
  return ids;
}

export async function createStaff(
  actor: Actor,
  input: z.infer<typeof staffCreateSchema>,
) {
  await connectToDatabase();
  const roleIds = await assertRolesGrantable(actor, input.roleIds);
  if (await UserModel.exists({ email: input.email }))
    throw new AppError("CONFLICT", "That email is already registered");
  try {
    const u = await UserModel.create({
      name: input.name,
      email: input.email,
      passwordHash: await hashPassword(input.password),
      passwordChangedAt: new Date(),
      accountType: "STAFF",
      status: "ACTIVE",
      roleIds,
    });
    return { id: String(u._id), email: u.email };
  } catch (e) {
    if ((e as { code?: number }).code === 11000)
      throw new AppError("CONFLICT", "That email is already registered");
    throw e;
  }
}

/** Never leave the shop without an active super admin. */
async function assertNotLastSuper(targetId: Types.ObjectId) {
  const sup = await RoleModel.findOne({ permissions: WILDCARD_PERMISSION }).lean();
  if (!sup) return;
  const others = await UserModel.countDocuments({
    _id: { $ne: targetId },
    accountType: "STAFF",
    status: "ACTIVE",
    roleIds: sup._id,
  });
  if (others === 0) throw new AppError("CONFLICT", "This is the last active super admin");
}

export async function updateStaff(
  actor: Actor,
  id: string,
  input: z.infer<typeof staffUpdateSchema>,
) {
  await connectToDatabase();
  if (id === actor.id && (input.roleIds || input.status)) {
    throw new AppError("FORBIDDEN", "You cannot change your own roles or status");
  }
  const target = await UserModel.findOne({
    _id: toObjectId(id),
    accountType: "STAFF",
  }).lean();
  if (!target) throw new AppError("NOT_FOUND", "Staff member not found");
  // You cannot manage someone more powerful than you.
  assertCanGrant(actor, await permissionsOf(target.roleIds));

  const set: Record<string, unknown> = {};
  if (input.name) set.name = input.name;
  const targetIsSuper = (await permissionsOf(target.roleIds)).includes(
    WILDCARD_PERMISSION,
  );
  if (input.roleIds) {
    set.roleIds = await assertRolesGrantable(actor, input.roleIds);
    const newPerms = await permissionsOf(set.roleIds as Types.ObjectId[]);
    if (targetIsSuper && !newPerms.includes(WILDCARD_PERMISSION))
      await assertNotLastSuper(target._id);
  }
  if (input.status) {
    set.status = input.status;
    if (input.status === "BLOCKED") {
      if (targetIsSuper) await assertNotLastSuper(target._id);
      set.blockedAt = new Date();
      set.blockedReason = input.reason;
    } else {
      set.blockedAt = undefined;
      set.blockedReason = undefined;
    }
  }
  await UserModel.updateOne({ _id: target._id }, { $set: set });
  // Changed roles or a block must take effect now, not at the next login.
  if (input.roleIds || input.status === "BLOCKED")
    await revokeAllSessionsForUser(target._id);
}

export async function resetStaffPassword(actor: Actor, id: string, password: string) {
  await connectToDatabase();
  if (id === actor.id)
    throw new AppError("FORBIDDEN", "Change your own password from your account");
  const target = await UserModel.findOne({
    _id: toObjectId(id),
    accountType: "STAFF",
  }).lean();
  if (!target) throw new AppError("NOT_FOUND", "Staff member not found");
  assertCanGrant(actor, await permissionsOf(target.roleIds));
  await UserModel.updateOne(
    { _id: target._id },
    {
      $set: {
        passwordHash: await hashPassword(passwordSchema.parse(password)),
        passwordChangedAt: new Date(),
        failedLoginAttempts: 0,
      },
      $unset: { lockedUntil: 1 },
    },
  );
  await revokeAllSessionsForUser(target._id);
}

/* ---------- customers ---------- */
export async function listCustomers(q: { q?: string; page?: number; tag?: string }) {
  await connectToDatabase();
  const page = q.page ?? 1;
  const PAGE = 25;
  const filter: Record<string, unknown> = { accountType: "CUSTOMER" };
  if (q.tag) filter.tags = q.tag;
  if (q.q) {
    const term = q.q
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9@.+ _-]/g, "");
    if (term)
      filter.$or = [
        { email: { $regex: `^${term.replace(/[.+]/g, "\\$&")}` } },
        { name: { $regex: term.replace(/[.+]/g, "\\$&"), $options: "i" } },
      ];
  }
  const [rows, total] = await Promise.all([
    UserModel.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * PAGE)
      .limit(PAGE)
      .lean(),
    UserModel.countDocuments(filter),
  ]);
  return {
    total,
    page,
    pageSize: PAGE,
    items: rows.map((u) => ({
      id: String(u._id),
      name: u.name,
      email: u.email,
      status: u.status,
      createdAt: u.createdAt,
      tags: u.tags ?? [],
    })),
  };
}

export async function getCustomer(id: string) {
  await connectToDatabase();
  const u = await UserModel.findOne({
    _id: toObjectId(id),
    accountType: "CUSTOMER",
  }).lean();
  if (!u) throw new AppError("NOT_FOUND", "Customer not found");
  const [orders, agg] = await Promise.all([
    OrderModel.find({ userId: u._id }).sort({ createdAt: -1 }).limit(10).lean(),
    OrderModel.aggregate<{ spent: number; n: number }>([
      {
        $match: {
          userId: u._id,
          status: { $in: ["CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"] },
        },
      },
      {
        $group: {
          _id: null,
          spent: { $sum: { $subtract: ["$pricing.total", "$amountRefunded"] } },
          n: { $sum: 1 },
        },
      },
    ]),
  ]);
  return {
    id: String(u._id),
    name: u.name,
    email: u.email,
    phone: u.phone,
    status: u.status,
    blockedReason: u.blockedReason,
    createdAt: u.createdAt,
    lastLoginAt: u.lastLoginAt,
    orderCount: agg[0]?.n ?? 0,
    totalSpent: agg[0]?.spent ?? 0,
    loyaltyPoints: u.loyaltyPoints ?? 0,
    tags: u.tags ?? [],
    recentOrders: orders.map((o) => ({
      orderNumber: o.orderNumber,
      status: o.status,
      total: o.pricing?.total ?? 0,
      createdAt: o.createdAt,
    })),
  };
}

export async function setCustomerBlocked(id: string, blocked: boolean, reason?: string) {
  await connectToDatabase();
  const u = await UserModel.findOne({
    _id: toObjectId(id),
    accountType: "CUSTOMER",
  }).lean();
  if (!u) throw new AppError("NOT_FOUND", "Customer not found");
  await UserModel.updateOne(
    { _id: u._id },
    blocked
      ? { $set: { status: "BLOCKED", blockedAt: new Date(), blockedReason: reason } }
      : { $set: { status: "ACTIVE" }, $unset: { blockedAt: 1, blockedReason: 1 } },
  );
  if (blocked) await revokeAllSessionsForUser(u._id);
}

export async function setCustomerTags(id: string, tags: string[]) {
  await connectToDatabase();
  const u = await UserModel.findOne({
    _id: toObjectId(id),
    accountType: "CUSTOMER",
  }).lean();
  if (!u) throw new AppError("NOT_FOUND", "Customer not found");
  await UserModel.updateOne({ _id: u._id }, { $set: { tags } });
}

export async function adjustCustomerPoints(id: string, delta: number) {
  await connectToDatabase();
  const filter: Record<string, unknown> = { _id: toObjectId(id), accountType: "CUSTOMER" };
  if (delta < 0) filter.loyaltyPoints = { $gte: -delta };
  const u = await UserModel.findOneAndUpdate(
    filter,
    { $inc: { loyaltyPoints: delta } },
    { returnDocument: "after" },
  ).lean();
  if (u) return u.loyaltyPoints;
  const exists = await UserModel.exists({ _id: toObjectId(id), accountType: "CUSTOMER" });
  if (!exists) throw new AppError("NOT_FOUND", "Customer not found");
  throw new AppError("VALIDATION_ERROR", "Points balance cannot go below zero");
}
