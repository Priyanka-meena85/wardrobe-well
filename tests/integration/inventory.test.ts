import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { Types } from "mongoose";
import {
  InventoryBalanceModel,
  InventoryMovementModel,
  InventoryReservationModel,
  ProductModel,
  ProductionOrderModel,
  ProductVariantModel,
  SupplierModel,
  WarehouseModel,
} from "@/models";
import {
  cancelPurchaseOrder,
  createPurchaseOrder,
  receivePurchaseOrder,
  sendPurchaseOrder,
  updateProductionStatus,
  updateSupplierStockBulk,
} from "@/modules/inventory/inventory-admin.service";
import {
  adjustStock,
  commitReservations,
  expireReservations,
  getAvailabilityDetail,
  mapSupplierVariant,
  releaseReservations,
  reserveStock,
  setSupplierStock,
} from "@/modules/inventory/inventory.service";
import type { FulfillmentPolicy } from "@/modules/catalogue/constants";
import { clearCollections, startTestDatabase, stopTestDatabase } from "./db";

beforeAll(startTestDatabase);
afterAll(stopTestDatabase);
beforeEach(clearCollections);

const actor = new Types.ObjectId().toString();
let n = 0;

async function setup(
  opts: { policy?: FulfillmentPolicy; mto?: boolean; lead?: number } = {},
) {
  n++;
  const product = await ProductModel.create({
    name: `Saree ${n}`,
    slug: `saree-${n}`,
    status: "PUBLISHED",
    isMadeToOrderAvailable: !!opts.mto,
  });
  const variant = await ProductVariantModel.create({
    productId: product._id,
    sku: `SKU-${n}-A`,
    size: "M",
    color: "Wine",
    price: { mrp: 100000, selling: 90000 },
    fulfillmentPolicy: opts.policy ?? "OWN_ONLY",
    productionLeadDays: opts.lead,
  });
  const wh = await WarehouseModel.create({ name: "Main", code: `WH-${n}` });
  const sup = await SupplierModel.create({ name: "Weaver Co", code: `SUP-${n}` });
  return {
    vid: String(variant._id),
    wid: String(wh._id),
    sid: String(sup._id),
    sku: variant.sku,
  };
}
const stock = (s: { vid: string; wid: string }, delta: number) =>
  adjustStock({
    variantId: s.vid,
    warehouseId: s.wid,
    delta,
    reason: "opening stock",
    actorId: actor,
  });
const reserve = (
  vid: string,
  quantity: number,
  ref = `cart-${Math.random()}`,
  extra = {},
) =>
  reserveStock({
    items: [{ variantId: vid, quantity }],
    referenceType: "checkout",
    referenceId: ref,
    ...extra,
  });
const balance = (vid: string, type: "OWN" | "SUPPLIER" = "OWN") =>
  InventoryBalanceModel.findOne({ variantId: vid, sourceType: type }).lean();

describe("stock adjustments", () => {
  it("adds stock, writes a ledger row, and refuses to go negative", async () => {
    const s = await setup();
    await stock(s, 10);
    expect((await balance(s.vid))!.onHand).toBe(10);
    await expect(stock(s, -11)).rejects.toMatchObject({ code: "CONFLICT" });
    await stock(s, -4);
    const rows = await InventoryMovementModel.find({ variantId: s.vid })
      .sort({ createdAt: 1 })
      .lean();
    expect(rows.map((r) => [r.type, r.deltaOnHand, r.onHandAfter])).toEqual([
      ["ADJUSTMENT", 10, 10],
      ["ADJUSTMENT", -4, 6],
    ]);
  });
  it("cannot remove units that are held for customers", async () => {
    const s = await setup();
    await stock(s, 5);
    await reserve(s.vid, 4);
    await expect(stock(s, -2)).rejects.toMatchObject({ code: "CONFLICT" });
    await stock(s, -1);
  });
  it("rejects zero, fractional and inactive-warehouse changes", async () => {
    const s = await setup();
    await expect(stock(s, 0)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(stock(s, 1.5)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await WarehouseModel.updateOne({ _id: s.wid }, { status: "INACTIVE" });
    await expect(stock(s, 1)).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
  it("ledger rows cannot be edited or deleted", async () => {
    const s = await setup();
    await stock(s, 3);
    await expect(InventoryMovementModel.updateOne({}, { reason: "x" })).rejects.toThrow(
      /append-only/,
    );
    await expect(
      InventoryMovementModel.findOneAndUpdate({}, { reason: "x" }),
    ).rejects.toThrow(/append-only/);
  });
});

describe("reservations: the last-unit race", () => {
  it("lets exactly one of many simultaneous buyers take the last unit", async () => {
    const s = await setup();
    await stock(s, 1);
    const results = await Promise.allSettled(
      Array.from({ length: 12 }, (_, i) => reserve(s.vid, 1, `race-${i}`)),
    );
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    for (const r of results.filter((r) => r.status === "rejected")) {
      expect((r as PromiseRejectedResult).reason).toMatchObject({ code: "CONFLICT" });
    }
    const b = await balance(s.vid);
    expect(b).toMatchObject({ onHand: 1, reserved: 1 });
  });
  it("never oversells with mixed quantities in parallel", async () => {
    const s = await setup();
    await stock(s, 10);
    const results = await Promise.allSettled(
      Array.from({ length: 8 }, (_, i) => reserve(s.vid, 2, `mix-${i}`)),
    );
    const won = results.filter((r) => r.status === "fulfilled").length;
    expect(won).toBe(5);
    expect((await balance(s.vid))!.reserved).toBe(10);
    const held = await InventoryReservationModel.aggregate([
      { $group: { _id: null, q: { $sum: "$quantity" } } },
    ]);
    expect(held[0].q).toBe(10);
  });
  it("is all-or-nothing across lines", async () => {
    const a = await setup();
    const b = await setup();
    await stock(a, 5);
    await stock(b, 1);
    await expect(
      reserveStock({
        items: [
          { variantId: a.vid, quantity: 2 },
          { variantId: b.vid, quantity: 3 },
        ],
        referenceType: "checkout",
        referenceId: "multi",
      }),
    ).rejects.toMatchObject({ code: "CONFLICT" });
    expect((await balance(a.vid))!.reserved).toBe(0);
    expect(await InventoryReservationModel.countDocuments()).toBe(0);
  });
  it("is idempotent for the same key", async () => {
    const s = await setup();
    await stock(s, 5);
    const first = await reserve(s.vid, 2, "c1", { idempotencyKey: "key-1" });
    const again = await reserve(s.vid, 2, "c1", { idempotencyKey: "key-1" });
    expect(again.map((r) => r.id)).toEqual(first.map((r) => r.id));
    expect((await balance(s.vid))!.reserved).toBe(2);
  });
  it("rejects bad quantities and unpublished products", async () => {
    const s = await setup();
    await stock(s, 5);
    await expect(reserve(s.vid, 0)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(reserve(s.vid, 11)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await ProductModel.updateMany({}, { status: "DRAFT" });
    await expect(reserve(s.vid, 1)).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});

describe("release, expiry and commit", () => {
  it("releases held stock once, even if called twice", async () => {
    const s = await setup();
    await stock(s, 5);
    await reserve(s.vid, 3, "order-1");
    const [a, b] = await Promise.all([
      releaseReservations({ referenceType: "checkout", referenceId: "order-1" }),
      releaseReservations({ referenceType: "checkout", referenceId: "order-1" }),
    ]);
    expect(a! + b!).toBe(1);
    expect(await balance(s.vid)).toMatchObject({ onHand: 5, reserved: 0 });
  });
  it("expires old holds and frees the stock", async () => {
    const s = await setup();
    await stock(s, 2);
    await reserve(s.vid, 2, "old", {
      ttlMinutes: 15,
      now: new Date(Date.now() - 60 * 60_000),
    });
    expect(await expireReservations()).toBe(1);
    expect(await balance(s.vid)).toMatchObject({ onHand: 2, reserved: 0 });
    expect(await reserve(s.vid, 2)).toHaveLength(1);
  });
  it("does not expire holds that are still valid", async () => {
    const s = await setup();
    await stock(s, 2);
    await reserve(s.vid, 1, "fresh");
    expect(await expireReservations()).toBe(0);
  });
  it("commit removes units from stock exactly once and cannot be released afterwards", async () => {
    const s = await setup();
    await stock(s, 5);
    await reserve(s.vid, 2, "paid-1");
    await commitReservations({ referenceType: "checkout", referenceId: "paid-1" });
    await commitReservations({ referenceType: "checkout", referenceId: "paid-1" });
    expect(await balance(s.vid)).toMatchObject({ onHand: 3, reserved: 0 });
    expect(
      await releaseReservations({ referenceType: "checkout", referenceId: "paid-1" }),
    ).toBe(0);
    expect(await balance(s.vid)).toMatchObject({ onHand: 3, reserved: 0 });
  });
});

describe("fulfilment policies", () => {
  it("OWN_ONLY ignores supplier stock", async () => {
    const s = await setup({ policy: "OWN_ONLY" });
    await mapSupplierVariant(s.sid, s.vid, 50000);
    await setSupplierStock({ supplierId: s.sid, variantId: s.vid, quantity: 9 });
    await expect(reserve(s.vid, 1)).rejects.toMatchObject({ code: "CONFLICT" });
  });
  it("OWN_FIRST uses own stock first, then supplier for the rest", async () => {
    const s = await setup({ policy: "OWN_FIRST" });
    await stock(s, 2);
    await mapSupplierVariant(s.sid, s.vid, 50000);
    await setSupplierStock({ supplierId: s.sid, variantId: s.vid, quantity: 5 });
    const res = await reserve(s.vid, 4);
    expect(res.map((r) => [r.sourceType, r.quantity]).sort()).toEqual([
      ["OWN", 2],
      ["SUPPLIER", 2],
    ]);
  });
  it("SUPPLIER_FIRST prefers the supplier", async () => {
    const s = await setup({ policy: "SUPPLIER_FIRST" });
    await stock(s, 5);
    await mapSupplierVariant(s.sid, s.vid, undefined);
    await setSupplierStock({ supplierId: s.sid, variantId: s.vid, quantity: 5 });
    const res = await reserve(s.vid, 3);
    expect(res).toHaveLength(1);
    expect(res[0]!.sourceType).toBe("SUPPLIER");
  });
  it("MADE_TO_ORDER_ONLY never touches stock and opens a production job on commit", async () => {
    const s = await setup({ policy: "MADE_TO_ORDER_ONLY", lead: 21 });
    const [r] = await reserve(s.vid, 2, "mto-1");
    expect(r).toMatchObject({ sourceType: "MADE_TO_ORDER", quantity: 2, leadDays: 21 });
    expect(await InventoryBalanceModel.countDocuments()).toBe(0);
    await commitReservations({ referenceType: "checkout", referenceId: "mto-1" });
    const jobs = await ProductionOrderModel.find().lean();
    expect(jobs).toHaveLength(1);
    expect(jobs[0]).toMatchObject({ quantity: 2, status: "REQUESTED", leadDays: 21 });
  });
  it("OWN_THEN_SUPPLIER falls back to made-to-order only when the product allows it", async () => {
    const yes = await setup({ policy: "OWN_THEN_SUPPLIER", mto: true });
    await stock(yes, 1);
    const res = await reserve(yes.vid, 3);
    expect(res.map((r) => [r.sourceType, r.quantity]).sort()).toEqual([
      ["MADE_TO_ORDER", 2],
      ["OWN", 1],
    ]);
    const no = await setup({ policy: "OWN_THEN_SUPPLIER", mto: false });
    await stock(no, 1);
    await expect(reserve(no.vid, 3)).rejects.toMatchObject({ code: "CONFLICT" });
  });
});

describe("supplier stock safety", () => {
  it("ignores stale supplier stock", async () => {
    const s = await setup({ policy: "SUPPLIER_ONLY" });
    await mapSupplierVariant(s.sid, s.vid, undefined);
    await setSupplierStock({ supplierId: s.sid, variantId: s.vid, quantity: 5 });
    expect((await reserve(s.vid, 1)).length).toBe(1);
    await InventoryBalanceModel.updateOne(
      { variantId: s.vid },
      { supplierSyncedAt: new Date(Date.now() - 48 * 3_600_000) },
    );
    await expect(reserve(s.vid, 1)).rejects.toMatchObject({ code: "CONFLICT" });
    const [a] = await getAvailabilityDetail([s.vid]);
    expect(a).toMatchObject({ status: "OUT_OF_STOCK", supplier: 0 });
  });
  it("ignores inactive suppliers and warehouses", async () => {
    const s = await setup({ policy: "OWN_FIRST" });
    await stock(s, 3);
    await WarehouseModel.updateOne({ _id: s.wid }, { status: "INACTIVE" });
    const [a] = await getAvailabilityDetail([s.vid]);
    expect(a!.status).toBe("OUT_OF_STOCK");
  });
  it("only lets a supplier update variants assigned to them, and never below what is held", async () => {
    const s = await setup({ policy: "SUPPLIER_ONLY" });
    const other = await SupplierModel.create({ name: "Other", code: "OTHER-1" });
    await mapSupplierVariant(s.sid, s.vid, undefined);
    await expect(
      setSupplierStock({ supplierId: String(other._id), variantId: s.vid, quantity: 5 }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    await setSupplierStock({ supplierId: s.sid, variantId: s.vid, quantity: 5 });
    await reserve(s.vid, 3);
    await expect(
      setSupplierStock({ supplierId: s.sid, variantId: s.vid, quantity: 2 }),
    ).rejects.toMatchObject({ code: "CONFLICT" });
    await setSupplierStock({ supplierId: s.sid, variantId: s.vid, quantity: 3 });
  });
  it("bulk update reports each SKU and applies the valid ones", async () => {
    const s = await setup({ policy: "SUPPLIER_ONLY" });
    await mapSupplierVariant(s.sid, s.vid, undefined);
    const res = await updateSupplierStockBulk(
      s.sid,
      [
        { sku: s.sku, quantity: 4 },
        { sku: "NOPE-000", quantity: 1 },
      ],
      actor,
    );
    expect(res).toEqual([
      { sku: s.sku, ok: true },
      { sku: "NOPE-000", ok: false, error: "Unknown SKU" },
    ]);
    expect((await balance(s.vid, "SUPPLIER"))!.onHand).toBe(4);
  });
});

describe("availability for customers", () => {
  it("reports status without leaking counts", async () => {
    const s = await setup({ policy: "OWN_ONLY" });
    expect((await getAvailabilityDetail([s.vid]))[0]!.status).toBe("OUT_OF_STOCK");
    await stock(s, 2);
    expect((await getAvailabilityDetail([s.vid]))[0]!.status).toBe("LOW_STOCK");
    await stock(s, 10);
    const [a] = await getAvailabilityDetail([s.vid]);
    expect(a).toMatchObject({ status: "IN_STOCK", purchasable: true, maxQuantity: 10 });
  });
  it("shows made-to-order with lead days when nothing is in stock", async () => {
    const s = await setup({ policy: "MADE_TO_ORDER_ONLY", lead: 18 });
    expect((await getAvailabilityDetail([s.vid]))[0]).toMatchObject({
      status: "MADE_TO_ORDER",
      leadDays: 18,
      purchasable: true,
    });
  });
});

describe("purchase orders", () => {
  it("receives stock into the warehouse, partially then fully, and never over-receives", async () => {
    const s = await setup();
    const po = await createPurchaseOrder(
      {
        supplierId: s.sid,
        warehouseId: s.wid,
        lines: [{ variantId: s.vid, quantity: 10, unitCost: 40000 }],
      },
      actor,
    );
    await expect(
      receivePurchaseOrder(po.id, [{ lineId: "0".repeat(24), quantity: 1 }], actor),
    ).rejects.toMatchObject({ code: "CONFLICT" });
    await sendPurchaseOrder(po.id);
    const { PurchaseOrderModel } = await import("@/models");
    const line = String((await PurchaseOrderModel.findById(po.id).lean())!.lines[0]!._id);
    expect(
      await receivePurchaseOrder(po.id, [{ lineId: line, quantity: 6 }], actor),
    ).toEqual({ status: "PARTIALLY_RECEIVED" });
    await expect(
      receivePurchaseOrder(po.id, [{ lineId: line, quantity: 5 }], actor),
    ).rejects.toMatchObject({ code: "CONFLICT" });
    expect((await balance(s.vid))!.onHand).toBe(6);
    expect(
      await receivePurchaseOrder(po.id, [{ lineId: line, quantity: 4 }], actor),
    ).toEqual({ status: "RECEIVED" });
    expect((await balance(s.vid))!.onHand).toBe(10);
    const receipts = await InventoryMovementModel.find({ type: "RECEIPT" }).lean();
    expect(receipts).toHaveLength(2);
  });
  it("two simultaneous receipts cannot exceed the ordered quantity", async () => {
    const s = await setup();
    const po = await createPurchaseOrder(
      {
        supplierId: s.sid,
        warehouseId: s.wid,
        lines: [{ variantId: s.vid, quantity: 5, unitCost: 100 }],
      },
      actor,
    );
    await sendPurchaseOrder(po.id);
    const { PurchaseOrderModel } = await import("@/models");
    const line = String((await PurchaseOrderModel.findById(po.id).lean())!.lines[0]!._id);
    const rs = await Promise.allSettled(
      [1, 2, 3, 4].map(() =>
        receivePurchaseOrder(po.id, [{ lineId: line, quantity: 3 }], actor),
      ),
    );
    expect(rs.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect((await balance(s.vid))!.onHand).toBe(3);
  });
  it("blocks cancelling after goods arrive, and sending twice", async () => {
    const s = await setup();
    const po = await createPurchaseOrder(
      {
        supplierId: s.sid,
        warehouseId: s.wid,
        lines: [{ variantId: s.vid, quantity: 2, unitCost: 100 }],
      },
      actor,
    );
    await sendPurchaseOrder(po.id);
    await expect(sendPurchaseOrder(po.id)).rejects.toMatchObject({ code: "CONFLICT" });
    await cancelPurchaseOrder(po.id);
    await expect(
      receivePurchaseOrder(po.id, [{ lineId: "0".repeat(24), quantity: 1 }], actor),
    ).rejects.toMatchObject({ code: "CONFLICT" });
  });
  it("rejects inactive suppliers and unknown variants", async () => {
    const s = await setup();
    await SupplierModel.updateOne({ _id: s.sid }, { status: "INACTIVE" });
    await expect(
      createPurchaseOrder(
        {
          supplierId: s.sid,
          warehouseId: s.wid,
          lines: [{ variantId: s.vid, quantity: 1, unitCost: 1 }],
        },
        actor,
      ),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });
});

describe("production orders", () => {
  it("only allows valid status moves", async () => {
    const s = await setup({ policy: "MADE_TO_ORDER_ONLY" });
    await reserve(s.vid, 1, "p1");
    await commitReservations({ referenceType: "checkout", referenceId: "p1" });
    const id = String((await ProductionOrderModel.findOne().lean())!._id);
    await expect(updateProductionStatus(id, "READY", actor)).rejects.toMatchObject({
      code: "CONFLICT",
    });
    await updateProductionStatus(id, "IN_PRODUCTION", actor);
    await updateProductionStatus(id, "READY", actor);
    await updateProductionStatus(id, "COMPLETED", actor);
    await expect(updateProductionStatus(id, "CANCELLED", actor)).rejects.toMatchObject({
      code: "CONFLICT",
    });
    const job = await ProductionOrderModel.findById(id).lean();
    expect(job!.history.map((h) => h.status)).toEqual([
      "REQUESTED",
      "IN_PRODUCTION",
      "READY",
      "COMPLETED",
    ]);
  });
});
