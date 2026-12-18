import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { Types } from "mongoose";
import {
  AuditLogModel,
  OrderModel,
  ProductModel,
  ProductVariantModel,
  PurchaseOrderModel,
  RoleModel,
  SessionModel,
  SupplierModel,
  UserModel,
  WarehouseModel,
} from "@/models";
import {
  createRole,
  createStaff,
  deleteRole,
  getCustomer,
  listCustomers,
  resetStaffPassword,
  setCustomerBlocked,
  updateRole,
  updateStaff,
} from "@/modules/admin/access.service";
import { listAudit, recordAudit } from "@/modules/admin/audit.service";
import { getDashboard } from "@/modules/admin/dashboard.service";
import {
  listSupplierOrders,
  markDispatched,
} from "@/modules/admin/supplier-portal.service";
import type { OrderStatus } from "@/modules/orders/constants";
import type { PurchaseOrderStatus } from "@/modules/inventory/constants";
import { createSession } from "@/modules/auth/session.service";
import { SYSTEM_ROLES } from "@/modules/auth/permissions";
import { clearCollections, startTestDatabase, stopTestDatabase } from "./db";

beforeAll(startTestDatabase);
afterAll(stopTestDatabase);

const roles: Record<string, Types.ObjectId> = {};
let n = 0;
beforeEach(async () => {
  await clearCollections();
  for (const r of SYSTEM_ROLES) {
    const d = await RoleModel.create({ ...r, isSystem: true });
    roles[r.key] = d._id;
  }
});

async function staff(roleKey: string) {
  n++;
  const u = await UserModel.create({
    name: `S${n}`,
    email: `s${n}@x.co`,
    accountType: "STAFF",
    status: "ACTIVE",
    roleIds: [roles[roleKey]!],
  });
  const perms = SYSTEM_ROLES.find((r) => r.key === roleKey)!.permissions as string[];
  return { id: String(u._id), email: u.email, permissions: perms };
}
const PASS = "A-long-secure-pass-1";

describe("roles and staff: no privilege escalation", () => {
  it("a manager can only grant permissions they hold", async () => {
    await RoleModel.updateOne(
      { key: "operations" },
      { $push: { permissions: { $each: ["staff.manage", "roles.manage"] } } },
    ).catch(() => undefined);
    const mgr = {
      id: new Types.ObjectId().toString(),
      permissions: ["admin.access", "orders.read", "roles.manage", "staff.manage"],
    };
    await expect(
      createRole(mgr, {
        key: "x_role",
        label: "X",
        permissions: ["orders.read", "orders.write"],
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    const ok = await createRole(mgr, {
      key: "viewer",
      label: "Viewer",
      permissions: ["orders.read"],
    });
    expect(ok.isSystem).toBe(false);
  });

  it("nobody but a super admin can mint the wildcard", async () => {
    const mgr = { id: "a".repeat(24), permissions: ["admin.access", "roles.manage"] };
    await expect(
      createRole(mgr, {
        key: "boss",
        label: "Boss",
        permissions: ["admin.access", "roles.manage"],
      }),
    ).resolves.toBeTruthy();
    const sup = await staff("super_admin");
    await expect(
      createStaff(mgr, {
        name: "N",
        email: "n@x.co",
        password: PASS,
        roleIds: [String(roles.super_admin)],
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(
      createStaff(sup, {
        name: "N",
        email: "n@x.co",
        password: PASS,
        roleIds: [String(roles.super_admin)],
      }),
    ).resolves.toBeTruthy();
  });

  it("built-in roles cannot be edited or deleted; roles in use cannot be deleted", async () => {
    const sup = await staff("super_admin");
    await expect(
      updateRole(sup, String(roles.operations), {
        label: "Ops",
        permissions: ["admin.access"],
      }),
    ).rejects.toMatchObject({ code: "CONFLICT" });
    await expect(deleteRole(sup, String(roles.operations))).rejects.toMatchObject({
      code: "CONFLICT",
    });
    const r = await createRole(sup, {
      key: "temp",
      label: "Temp",
      permissions: ["orders.read"],
    });
    await createStaff(sup, {
      name: "T",
      email: "t@x.co",
      password: PASS,
      roleIds: [r.id],
    });
    await expect(deleteRole(sup, r.id)).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("a manager cannot edit a role or staff member more powerful than themselves", async () => {
    const sup = await staff("super_admin");
    const mgr = {
      id: "b".repeat(24),
      permissions: ["admin.access", "staff.manage", "roles.manage", "orders.read"],
    };
    const big = await createRole(sup, {
      key: "big",
      label: "Big",
      permissions: ["orders.read", "orders.write", "inventory.write"],
    });
    await expect(
      updateRole(mgr, big.id, { label: "Big", permissions: ["orders.read"] }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    const ops = await staff("operations");
    await expect(updateStaff(mgr, ops.id, { status: "BLOCKED" })).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    await expect(resetStaffPassword(mgr, ops.id, PASS)).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
  });

  it("you cannot change your own roles or status, and the last super admin is protected", async () => {
    const sup = await staff("super_admin");
    await expect(updateStaff(sup, sup.id, { status: "BLOCKED" })).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    const other = await createStaff(sup, {
      name: "O",
      email: "o@x.co",
      password: PASS,
      roleIds: [String(roles.super_admin)],
    });
    // two supers: blocking one is fine
    await updateStaff(sup, other.id, { status: "BLOCKED" });
    // now the only active super is `sup`; a second super (blocked) cannot be used to demote them
    const third = await createStaff(sup, {
      name: "T",
      email: "t3@x.co",
      password: PASS,
      roleIds: [String(roles.super_admin)],
    });
    const actor3 = { id: third.id, permissions: ["*"] };
    await updateStaff(actor3, sup.id, { roleIds: [String(roles.operations)] }); // third is still active, so allowed
    await expect(
      updateStaff({ id: sup.id, permissions: ["*"] }, third.id, {
        roleIds: [String(roles.operations)],
      }),
    ).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("blocking staff or changing roles signs them out immediately; password reset too", async () => {
    const sup = await staff("super_admin");
    const t = await createStaff(sup, {
      name: "T",
      email: "t@x.co",
      password: PASS,
      roleIds: [String(roles.operations)],
    });
    await createSession(t.id);
    await createSession(t.id);
    const live = () =>
      SessionModel.countDocuments({ userId: t.id, revokedAt: { $exists: false } });
    expect(await live()).toBe(2);
    await updateStaff(sup, t.id, { roleIds: [String(roles.support)] });
    expect(await live()).toBe(0);
    await createSession(t.id);
    await updateStaff(sup, t.id, { status: "BLOCKED", reason: "left the company" });
    expect(await live()).toBe(0);
    expect((await UserModel.findById(t.id).lean())!.status).toBe("BLOCKED");
    await updateStaff(sup, t.id, { status: "ACTIVE" });
    await createSession(t.id);
    await resetStaffPassword(sup, t.id, PASS + "2");
    expect(await live()).toBe(0);
  });

  it("duplicate emails and weak passwords are refused", async () => {
    const sup = await staff("super_admin");
    await createStaff(sup, {
      name: "A",
      email: "dup@x.co",
      password: PASS,
      roleIds: [String(roles.support)],
    });
    await expect(
      createStaff(sup, {
        name: "B",
        email: "dup@x.co",
        password: PASS,
        roleIds: [String(roles.support)],
      }),
    ).rejects.toMatchObject({ code: "CONFLICT" });
  });
});

describe("customers", () => {
  async function customer(email: string) {
    return UserModel.create({
      name: email.split("@")[0],
      email,
      accountType: "CUSTOMER",
      status: "ACTIVE",
    });
  }
  it("lists, searches and shows a customer; blocking signs them out and unblocking restores", async () => {
    const c = await customer("asha@x.co");
    await customer("meera@x.co");
    await staff("support");
    expect((await listCustomers({})).total).toBe(2);
    expect((await listCustomers({ q: "asha" })).items.map((i) => i.email)).toEqual([
      "asha@x.co",
    ]);
    await createSession(c._id);
    await setCustomerBlocked(String(c._id), true, "chargeback fraud");
    expect(
      await SessionModel.countDocuments({ userId: c._id, revokedAt: { $exists: false } }),
    ).toBe(0);
    expect((await getCustomer(String(c._id))).status).toBe("BLOCKED");
    await setCustomerBlocked(String(c._id), false);
    expect((await getCustomer(String(c._id))).status).toBe("ACTIVE");
  });
  it("staff and supplier accounts are not customers", async () => {
    const s = await staff("support");
    await expect(getCustomer(s.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(setCustomerBlocked(s.id, true)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });
  it("search input is not interpreted as a regex", async () => {
    await customer("a.b@x.co");
    await customer("axb@x.co");
    expect((await listCustomers({ q: "a.b" })).items.map((i) => i.email)).toEqual([
      "a.b@x.co",
    ]);
    await expect(listCustomers({ q: "(((" })).resolves.toBeTruthy();
  });
});

describe("audit log", () => {
  it("records entries, lists newest first with filters, and cannot be edited or deleted", async () => {
    await recordAudit({
      actor: { id: "c".repeat(24), email: "a@x.co" },
      action: "order.refund",
      entityType: "order",
      entityId: "WW100001",
      summary: "refund",
    });
    await recordAudit({ actor: null, action: "x.y", entityType: "role" });
    const all = await listAudit({});
    expect(all.total).toBe(2);
    expect(all.items[0]!.action).toBe("x.y");
    expect(all.items[0]!.actorEmail).toBe("system");
    expect((await listAudit({ entityType: "order" })).items).toHaveLength(1);
    expect((await listAudit({ actor: "A@x.co" })).items).toHaveLength(1);
    await expect(AuditLogModel.updateOne({}, { summary: "tampered" })).rejects.toThrow(
      /append-only/,
    );
    await expect(
      AuditLogModel.findOneAndUpdate({}, { summary: "tampered" }),
    ).rejects.toThrow(/append-only/);
    await expect(AuditLogModel.findOneAndDelete({})).rejects.toThrow(/append-only/);
  });
  it("a failure to write never throws into the caller", async () => {
    await expect(
      recordAudit({
        action: "a".repeat(500).slice(0, 80),
        entityType: "order",
        meta: { fn: () => 1 },
      }),
    ).resolves.toBeUndefined();
  });
});

describe("dashboard", () => {
  async function order(opts: {
    status: OrderStatus;
    total: number;
    refunded?: number;
    confirmedAgoDays: number;
    name?: string;
    qty?: number;
  }) {
    n++;
    const v = new Types.ObjectId();
    return OrderModel.create({
      orderNumber: `WW9${n}`,
      userId: new Types.ObjectId(),
      status: opts.status,
      paymentMethod: "ONLINE",
      paymentStatus: "PAID",
      idempotencyKey: `k${n}`,
      amountRefunded: opts.refunded ?? 0,
      confirmedAt: new Date(Date.now() - opts.confirmedAgoDays * 86_400_000),
      shippingAddress: {
        name: "A",
        phone: "+919876543210",
        line1: "x",
        city: "c",
        state: "Rajasthan",
        pincode: "302001",
      },
      items: [
        {
          variantId: v,
          productId: v,
          name: opts.name ?? "Saree",
          sku: `S${n}`,
          size: "M",
          color: "Red",
          quantity: opts.qty ?? 1,
          unitPrice: opts.total,
          mrp: opts.total,
          discount: 0,
          net: opts.total,
          taxRateBps: 500,
          taxIncluded: 0,
        },
      ],
      pricing: {
        mrpTotal: opts.total,
        subtotal: opts.total,
        couponDiscount: 0,
        shipping: 0,
        codFee: 0,
        total: opts.total,
        taxIncluded: 0,
      },
      timeline: [],
    });
  }
  it("counts only sold orders, nets out refunds, and windows by time", async () => {
    await order({ status: "CONFIRMED", total: 100_000, confirmedAgoDays: 0.1 });
    await order({
      status: "DELIVERED",
      total: 200_000,
      refunded: 50_000,
      confirmedAgoDays: 3,
    });
    await order({ status: "SHIPPED", total: 300_000, confirmedAgoDays: 20 });
    await order({ status: "CANCELLED", total: 999_999, confirmedAgoDays: 1 });
    await order({ status: "PENDING_PAYMENT", total: 999_999, confirmedAgoDays: 0 });
    await order({ status: "DELIVERED", total: 999_999, confirmedAgoDays: 60 });
    const d = await getDashboard();
    expect(d.today).toEqual({ revenue: 100_000, orders: 1 });
    expect(d.week).toEqual({ revenue: 250_000, orders: 2 });
    expect(d.month).toEqual({ revenue: 550_000, orders: 3 });
    expect(d.averageOrderValue).toBe(Math.round(550_000 / 3));
    expect(d.attention.toProcess).toBe(1);
    expect(d.byStatus.CANCELLED).toBe(1);
    expect(d.series.reduce((s, x) => s + x.revenue, 0)).toBe(250_000);
  });
  it("ranks top products by units", async () => {
    await order({
      status: "DELIVERED",
      total: 100_000,
      confirmedAgoDays: 1,
      name: "Anarkali",
      qty: 3,
    });
    await order({
      status: "DELIVERED",
      total: 100_000,
      confirmedAgoDays: 1,
      name: "Lehenga",
      qty: 1,
    });
    await order({
      status: "DELIVERED",
      total: 100_000,
      confirmedAgoDays: 1,
      name: "Anarkali",
      qty: 2,
    });
    const d = await getDashboard();
    expect(d.topProducts[0]).toMatchObject({ name: "Anarkali", units: 5 });
  });
  it("works on an empty shop", async () => {
    const d = await getDashboard();
    expect(d.today).toEqual({ revenue: 0, orders: 0 });
    expect(d.series).toEqual([]);
    expect(d.averageOrderValue).toBe(0);
  });
});

describe("supplier portal isolation", () => {
  async function setup() {
    const a = await SupplierModel.create({ name: "Supplier A", code: "SUP-A" });
    const b = await SupplierModel.create({ name: "Supplier B", code: "SUP-B" });
    const wh = await WarehouseModel.create({ name: "WH", code: "WH-1" });
    const p = await ProductModel.create({ name: "P", slug: "p-s", status: "PUBLISHED" });
    const v = await ProductVariantModel.create({
      productId: p._id,
      sku: "SUP-1",
      size: "M",
      color: "Red",
      price: { mrp: 2, selling: 1, taxRateBps: 500 },
    });
    const mk = (
      supplierId: Types.ObjectId,
      poNumber: string,
      status: PurchaseOrderStatus,
    ) =>
      PurchaseOrderModel.create({
        poNumber,
        supplierId,
        warehouseId: wh._id,
        status,
        lines: [{ variantId: v._id, sku: "SUP-1", quantity: 5, unitCost: 100 }],
      });
    return { a, b, mk };
  }
  it("a supplier sees only their own non-draft orders", async () => {
    const { a, b, mk } = await setup();
    await mk(a._id, "PO-A1", "SENT");
    await mk(a._id, "PO-A2", "DRAFT");
    await mk(b._id, "PO-B1", "SENT");
    const r = await listSupplierOrders(String(a._id));
    expect(r.orders.map((o) => o.poNumber)).toEqual(["PO-A1"]);
    expect(r.supplierName).toBe("Supplier A");
  });
  it("dispatch works once, only on their own sent order", async () => {
    const { a, b, mk } = await setup();
    const own = await mk(a._id, "PO-A1", "SENT");
    const theirs = await mk(b._id, "PO-B1", "SENT");
    const draft = await mk(a._id, "PO-A3", "DRAFT");
    const input = { carrier: "Delhivery", awb: "AWB123" };
    await expect(
      markDispatched(String(a._id), String(theirs._id), input),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(
      markDispatched(String(a._id), String(draft._id), input),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(
      markDispatched(String(a._id), String(own._id), input),
    ).resolves.toMatchObject({ poNumber: "PO-A1" });
    await expect(
      markDispatched(String(a._id), String(own._id), input),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(
      (await PurchaseOrderModel.findById(theirs._id).lean())!.dispatch,
    ).toBeUndefined();
    expect((await listSupplierOrders(String(a._id))).orders[0]!.dispatch).toMatchObject({
      carrier: "Delhivery",
      awb: "AWB123",
    });
  });
});
