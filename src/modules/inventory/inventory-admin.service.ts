import "server-only";
import mongoose from "mongoose";
import { AppError } from "@/lib/api/errors";
import { connectToDatabase } from "@/lib/db/mongoose";
import {
  InventoryBalanceModel,
  InventoryMovementModel,
  InventoryReservationModel,
  ProductionOrderModel,
  ProductVariantModel,
  PurchaseOrderModel,
  SupplierModel,
  WarehouseModel,
} from "@/models";
import { toObjectId } from "@/modules/catalogue/catalogue.service";
import { PRODUCTION_TRANSITIONS, type ProductionStatus } from "./constants";
import { adjustStock, setSupplierStock } from "./inventory.service";
import type { z } from "zod";
import type {
  purchaseOrderInputSchema,
  stockListQuerySchema,
  supplierInputSchema,
  supplierUpdateSchema,
  warehouseInputSchema,
  warehouseUpdateSchema,
} from "./schemas";

const PAGE = 30;
const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function duplicate<T>(p: Promise<T>, what: string) {
  return p.catch((e) => {
    if ((e as { code?: number }).code === 11000)
      throw new AppError("CONFLICT", `${what} already exists`);
    throw e;
  });
}

/* Warehouses and suppliers ------------------------------------------ */

export async function listWarehouses() {
  await connectToDatabase();
  const rows = await WarehouseModel.find().sort({ name: 1 }).lean();
  return rows.map((w) => ({ ...w, id: String(w._id), _id: undefined }));
}
export async function createWarehouse(input: z.infer<typeof warehouseInputSchema>) {
  await connectToDatabase();
  const doc = await duplicate(WarehouseModel.create(input), "A warehouse with that code");
  return { id: String(doc._id) };
}
export async function updateWarehouse(
  id: string,
  input: z.infer<typeof warehouseUpdateSchema>,
) {
  await connectToDatabase();
  const r = await duplicate(
    WarehouseModel.findByIdAndUpdate(
      toObjectId(id),
      { $set: input },
      { returnDocument: "after" },
    ).lean(),
    "A warehouse with that code",
  );
  if (!r) throw new AppError("NOT_FOUND", "Warehouse not found");
  return { id };
}

export async function listSuppliers() {
  await connectToDatabase();
  const rows = await SupplierModel.find().sort({ name: 1 }).lean();
  return rows.map((s) => ({ ...s, id: String(s._id), _id: undefined }));
}
export async function createSupplier(input: z.infer<typeof supplierInputSchema>) {
  await connectToDatabase();
  const doc = await duplicate(SupplierModel.create(input), "A supplier with that code");
  return { id: String(doc._id) };
}
export async function updateSupplier(
  id: string,
  input: z.infer<typeof supplierUpdateSchema>,
) {
  await connectToDatabase();
  const r = await duplicate(
    SupplierModel.findByIdAndUpdate(
      toObjectId(id),
      { $set: input },
      { returnDocument: "after" },
    ).lean(),
    "A supplier with that code",
  );
  if (!r) throw new AppError("NOT_FOUND", "Supplier not found");
  return { id };
}

/* Stock listing ------------------------------------------------------ */

export type StockRow = {
  balanceId: string;
  variantId: string;
  sku: string;
  productName: string;
  size: string;
  color: string;
  sourceType: "OWN" | "SUPPLIER";
  location: string;
  onHand: number;
  reserved: number;
  available: number;
  low: boolean;
  supplierSyncedAt?: Date;
};

type AggRow = {
  _id: unknown;
  variantId: unknown;
  variant: { sku: string; size: string; color: string };
  product?: { name: string }[];
  wh?: { name: string }[];
  sup?: { name: string }[];
  sourceType: "OWN" | "SUPPLIER";
  onHand: number;
  reserved: number;
  lowStockThreshold?: number;
  supplierSyncedAt?: Date;
};

export async function listStock(q: z.infer<typeof stockListQuerySchema>) {
  await connectToDatabase();
  const match: Record<string, unknown> = {};
  if (q.sku) match["variant.sku"] = { $regex: `^${escapeRegex(q.sku.toUpperCase())}` };
  const pipeline: mongoose.PipelineStage[] = [
    {
      $lookup: {
        from: "productVariants",
        localField: "variantId",
        foreignField: "_id",
        as: "variant",
      },
    },
    { $unwind: "$variant" },
    ...(q.sku ? [{ $match: match }] : []),
    ...(q.lowOnly
      ? [
          {
            $match: {
              $expr: {
                $lte: [{ $subtract: ["$onHand", "$reserved"] }, "$lowStockThreshold"],
              },
            },
          },
        ]
      : []),
    {
      $lookup: {
        from: "products",
        localField: "variant.productId",
        foreignField: "_id",
        as: "product",
      },
    },
    {
      $lookup: {
        from: "warehouses",
        localField: "warehouseId",
        foreignField: "_id",
        as: "wh",
      },
    },
    {
      $lookup: {
        from: "suppliers",
        localField: "supplierId",
        foreignField: "_id",
        as: "sup",
      },
    },
    { $sort: { "variant.sku": 1, sourceType: 1 } },
    {
      $facet: {
        items: [{ $skip: (q.page - 1) * q.limit }, { $limit: q.limit }],
        total: [{ $count: "n" }],
      },
    },
  ];
  const [res] = await InventoryBalanceModel.aggregate(pipeline);
  const items: StockRow[] = (res?.items ?? []).map((b: AggRow) => ({
    balanceId: String(b._id),
    variantId: String(b.variantId),
    sku: b.variant.sku,
    productName: b.product?.[0]?.name ?? "",
    size: b.variant.size,
    color: b.variant.color,
    sourceType: b.sourceType,
    location: b.wh?.[0]?.name ?? b.sup?.[0]?.name ?? "",
    onHand: b.onHand,
    reserved: b.reserved,
    available: b.onHand - b.reserved,
    low: b.onHand - b.reserved <= (b.lowStockThreshold ?? 0),
    supplierSyncedAt: b.supplierSyncedAt,
  }));
  const total: number = res?.total?.[0]?.n ?? 0;
  return {
    items,
    total,
    page: q.page,
    totalPages: Math.max(1, Math.ceil(total / q.limit)),
  };
}

export async function listMovements(variantId: string) {
  await connectToDatabase();
  const rows = await InventoryMovementModel.find({ variantId: toObjectId(variantId) })
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  return rows.map((m) => ({ ...m, id: String(m._id), _id: undefined }));
}

/* Supplier self-service ---------------------------------------------- */

export async function listSupplierStock(supplierId: string) {
  await connectToDatabase();
  const rows = await InventoryBalanceModel.find({
    sourceType: "SUPPLIER",
    locationKey: supplierId,
  }).lean();
  const variants = await ProductVariantModel.find({
    _id: { $in: rows.map((r) => r.variantId) },
  }).lean();
  const byId = new Map(variants.map((v) => [String(v._id), v]));
  return rows.map((r) => {
    const v = byId.get(String(r.variantId));
    return {
      sku: v?.sku ?? "",
      size: v?.size ?? "",
      color: v?.color ?? "",
      quantity: r.onHand,
      reserved: r.reserved,
      syncedAt: r.supplierSyncedAt,
    };
  });
}

/** Bulk update by SKU. Reports per-row outcome; one bad SKU never blocks the others. */
export async function updateSupplierStockBulk(
  supplierId: string,
  items: { sku: string; quantity: number }[],
  actorId: string,
) {
  await connectToDatabase();
  const variants = await ProductVariantModel.find(
    { sku: { $in: items.map((i) => i.sku) } },
    { sku: 1 },
  ).lean();
  const bySku = new Map(variants.map((v) => [v.sku, String(v._id)]));
  const results: { sku: string; ok: boolean; error?: string }[] = [];
  for (const item of items) {
    const variantId = bySku.get(item.sku);
    if (!variantId) {
      results.push({ sku: item.sku, ok: false, error: "Unknown SKU" });
      continue;
    }
    try {
      await setSupplierStock({ supplierId, variantId, quantity: item.quantity, actorId });
      results.push({ sku: item.sku, ok: true });
    } catch (e) {
      results.push({
        sku: item.sku,
        ok: false,
        error: e instanceof AppError ? e.message : "Failed",
      });
    }
  }
  return results;
}

/* Purchase orders ---------------------------------------------------- */

function newPoNumber() {
  const d = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  return `PO-${d}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
}

export async function createPurchaseOrder(
  input: z.infer<typeof purchaseOrderInputSchema>,
  actorId: string,
) {
  await connectToDatabase();
  const [supplier, warehouse, variants] = await Promise.all([
    SupplierModel.findById(toObjectId(input.supplierId)).lean(),
    WarehouseModel.findById(toObjectId(input.warehouseId)).lean(),
    ProductVariantModel.find({
      _id: { $in: input.lines.map((l) => toObjectId(l.variantId)) },
    }).lean(),
  ]);
  if (!supplier || supplier.status !== "ACTIVE")
    throw new AppError("VALIDATION_ERROR", "Supplier not found or inactive");
  if (!warehouse || warehouse.status !== "ACTIVE")
    throw new AppError("VALIDATION_ERROR", "Warehouse not found or inactive");
  const skuById = new Map(variants.map((v) => [String(v._id), v.sku]));
  if (input.lines.some((l) => !skuById.has(l.variantId)))
    throw new AppError("VALIDATION_ERROR", "A line has an unknown variant");
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const doc = await PurchaseOrderModel.create({
        poNumber: newPoNumber(),
        supplierId: supplier._id,
        warehouseId: warehouse._id,
        notes: input.notes,
        createdBy: toObjectId(actorId),
        lines: input.lines.map((l) => ({ ...l, sku: skuById.get(l.variantId) })),
      });
      return { id: String(doc._id), poNumber: doc.poNumber };
    } catch (e) {
      if ((e as { code?: number }).code !== 11000) throw e;
    }
  }
  throw new AppError("INTERNAL_ERROR", "Could not allocate a PO number");
}

export async function listPurchaseOrders(q: { status?: string; page: number }) {
  await connectToDatabase();
  const filter = q.status ? { status: q.status as "DRAFT" } : {};
  const [rows, total] = await Promise.all([
    PurchaseOrderModel.find(filter)
      .sort({ createdAt: -1 })
      .skip((q.page - 1) * PAGE)
      .limit(PAGE)
      .lean(),
    PurchaseOrderModel.countDocuments(filter),
  ]);
  return { items: rows.map((p) => ({ ...p, id: String(p._id), _id: undefined })), total };
}

async function getPo(id: string) {
  const po = await PurchaseOrderModel.findById(toObjectId(id)).lean();
  if (!po) throw new AppError("NOT_FOUND", "Purchase order not found");
  return po;
}

export async function sendPurchaseOrder(id: string) {
  await connectToDatabase();
  const r = await PurchaseOrderModel.findOneAndUpdate(
    { _id: toObjectId(id), status: "DRAFT" },
    { $set: { status: "SENT", sentAt: new Date() } },
  ).lean();
  if (!r) {
    await getPo(id);
    throw new AppError("CONFLICT", "Only draft orders can be sent");
  }
}

export async function cancelPurchaseOrder(id: string) {
  await connectToDatabase();
  const r = await PurchaseOrderModel.findOneAndUpdate(
    {
      _id: toObjectId(id),
      status: { $in: ["DRAFT", "SENT"] },
      "lines.receivedQuantity": { $not: { $gt: 0 } },
    },
    { $set: { status: "CANCELLED" } },
  ).lean();
  if (!r) {
    await getPo(id);
    throw new AppError("CONFLICT", "Orders with received stock cannot be cancelled");
  }
}

/**
 * Receive goods. All lines and the stock increase happen in one transaction, and a line can
 * never receive more than was ordered, even if two people press "receive" together.
 */
export async function receivePurchaseOrder(
  id: string,
  receipts: { lineId: string; quantity: number }[],
  actorId: string,
) {
  await connectToDatabase();
  return mongoose.connection.transaction(async (session) => {
    const po = await PurchaseOrderModel.findById(toObjectId(id), null, {
      session,
    }).lean();
    if (!po) throw new AppError("NOT_FOUND", "Purchase order not found");
    if (po.status !== "SENT" && po.status !== "PARTIALLY_RECEIVED") {
      throw new AppError("CONFLICT", "Only sent orders can be received");
    }
    for (const r of receipts) {
      const line = po.lines.find((l) => String(l._id) === r.lineId);
      if (!line) throw new AppError("VALIDATION_ERROR", "Unknown line on this order");
      const upd = await PurchaseOrderModel.updateOne(
        {
          _id: po._id,
          lines: {
            $elemMatch: {
              _id: line._id,
              receivedQuantity: { $lte: line.quantity - r.quantity },
            },
          },
        },
        { $inc: { "lines.$.receivedQuantity": r.quantity } },
        { session },
      );
      if (upd.modifiedCount !== 1) {
        throw new AppError(
          "CONFLICT",
          `Cannot receive more than ordered for ${line.sku}`,
        );
      }
      await adjustStock({
        variantId: String(line.variantId),
        warehouseId: String(po.warehouseId),
        delta: r.quantity,
        type: "RECEIPT",
        reason: `Received against ${po.poNumber}`,
        actorId,
        referenceType: "purchaseOrder",
        referenceId: String(po._id),
        session,
      });
    }
    const fresh = await PurchaseOrderModel.findById(po._id, null, { session }).lean();
    const done = fresh!.lines.every((l) => (l.receivedQuantity ?? 0) >= l.quantity);
    const status = done ? "RECEIVED" : "PARTIALLY_RECEIVED";
    await PurchaseOrderModel.updateOne(
      { _id: po._id },
      { $set: { status } },
      { session },
    );
    return { status };
  });
}

/* Production orders -------------------------------------------------- */

export async function listProductionOrders(q: { status?: string; page: number }) {
  await connectToDatabase();
  const filter = q.status ? { status: q.status as "REQUESTED" } : {};
  const [rows, total] = await Promise.all([
    ProductionOrderModel.find(filter)
      .sort({ dueDate: 1 })
      .skip((q.page - 1) * PAGE)
      .limit(PAGE)
      .lean(),
    ProductionOrderModel.countDocuments(filter),
  ]);
  return { items: rows.map((p) => ({ ...p, id: String(p._id), _id: undefined })), total };
}

export async function updateProductionStatus(
  id: string,
  to: ProductionStatus,
  actorId: string,
) {
  await connectToDatabase();
  const current = await ProductionOrderModel.findById(toObjectId(id)).lean();
  if (!current) throw new AppError("NOT_FOUND", "Production order not found");
  if (!PRODUCTION_TRANSITIONS[current.status].includes(to)) {
    throw new AppError("CONFLICT", `Cannot move from ${current.status} to ${to}`);
  }
  // Conditional on the status we validated, so concurrent updates cannot skip a step.
  const r = await ProductionOrderModel.findOneAndUpdate(
    { _id: current._id, status: current.status },
    {
      $set: { status: to },
      $push: { history: { status: to, at: new Date(), by: toObjectId(actorId) } },
    },
  ).lean();
  if (!r)
    throw new AppError(
      "CONFLICT",
      "Order was updated by someone else. Refresh and retry",
    );
  if (to === "CANCELLED" && current.reservationId) {
    await InventoryReservationModel.updateOne(
      { _id: current.reservationId, status: "ACTIVE" },
      { $set: { status: "RELEASED" } },
    );
  }
}
