import "server-only";
import mongoose, { type ClientSession, type Types } from "mongoose";
import { AppError } from "@/lib/api/errors";
import { connectToDatabase } from "@/lib/db/mongoose";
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
import type {
  FulfillmentPolicy,
  InventorySourceType,
} from "@/modules/catalogue/constants";
import { toObjectId } from "@/modules/catalogue/catalogue.service";
import {
  DEFAULT_RESERVATION_MINUTES,
  LOW_STOCK_UNITS,
  SOURCE_ORDER,
  type MovementType,
} from "./constants";

const DEFAULT_MTO_LEAD_DAYS = 14;
const MAX_PER_LINE = 10;

type Id = Types.ObjectId | string;

/* ------------------------------------------------------------------ */
/* Atomic primitives                                                   */
/* ------------------------------------------------------------------ */

/**
 * The only way counters change. One conditional update keeps all three invariants
 * true under concurrency: onHand >= 0, reserved >= 0, reserved <= onHand.
 * Returns null (and changes nothing) when the change would break one.
 */
export async function applyDelta(
  balanceId: Id,
  dOnHand: number,
  dReserved: number,
  session?: ClientSession,
) {
  return InventoryBalanceModel.findOneAndUpdate(
    {
      _id: balanceId,
      $expr: {
        $and: [
          { $gte: [{ $add: ["$onHand", dOnHand] }, 0] },
          { $gte: [{ $add: ["$reserved", dReserved] }, 0] },
          { $gte: [{ $add: ["$onHand", dOnHand] }, { $add: ["$reserved", dReserved] }] },
        ],
      },
    },
    { $inc: { onHand: dOnHand, reserved: dReserved } },
    { returnDocument: "after", session },
  ).lean();
}

type MovementInput = {
  variantId: Id;
  balanceId: Id;
  type: MovementType;
  deltaOnHand?: number;
  deltaReserved?: number;
  onHandAfter: number;
  reservedAfter: number;
  reason?: string;
  actorId?: Id;
  referenceType?: string;
  referenceId?: string;
};

export async function recordMovement(m: MovementInput, session?: ClientSession) {
  await InventoryMovementModel.create(
    [{ ...m, deltaOnHand: m.deltaOnHand ?? 0, deltaReserved: m.deltaReserved ?? 0 }],
    { session },
  );
}

/** Find or create the balance row for a variant at a location. Safe under concurrent creation. */
export async function ensureBalance(
  variantId: Id,
  source: { type: "OWN"; warehouseId: Id } | { type: "SUPPLIER"; supplierId: Id },
  session?: ClientSession,
) {
  const locationKey =
    source.type === "OWN" ? String(source.warehouseId) : String(source.supplierId);
  const key = {
    variantId: toObjectId(String(variantId)),
    sourceType: source.type,
    locationKey,
  };
  const insert =
    source.type === "OWN"
      ? { warehouseId: toObjectId(String(source.warehouseId)) }
      : { supplierId: toObjectId(String(source.supplierId)) };
  try {
    await InventoryBalanceModel.updateOne(
      key,
      { $setOnInsert: { ...insert, onHand: 0, reserved: 0 } },
      { upsert: true, session },
    );
  } catch (e) {
    if ((e as { code?: number }).code !== 11000) throw e; // lost the creation race: row exists
  }
  const row = await InventoryBalanceModel.findOne(key, null, { session }).lean();
  if (!row) throw new AppError("INTERNAL_ERROR", "Could not create stock record");
  return row;
}

/* ------------------------------------------------------------------ */
/* Stock changes by staff                                              */
/* ------------------------------------------------------------------ */

/** Add or remove units at one warehouse. Negative results and dipping below reserved are refused. */
export async function adjustStock(input: {
  variantId: string;
  warehouseId: string;
  delta: number;
  reason: string;
  type?: Extract<MovementType, "RECEIPT" | "ADJUSTMENT">;
  actorId?: string;
  referenceType?: string;
  referenceId?: string;
  session?: ClientSession;
}) {
  if (!Number.isInteger(input.delta) || input.delta === 0) {
    throw new AppError("VALIDATION_ERROR", "Change must be a non-zero whole number");
  }
  await connectToDatabase();
  const [variant, warehouse] = await Promise.all([
    ProductVariantModel.exists({ _id: toObjectId(input.variantId) }),
    WarehouseModel.findOne({ _id: toObjectId(input.warehouseId) }).lean(),
  ]);
  if (!variant) throw new AppError("NOT_FOUND", "Variant not found");
  if (!warehouse || warehouse.status !== "ACTIVE") {
    throw new AppError("NOT_FOUND", "Warehouse not found or inactive");
  }
  const balance = await ensureBalance(
    input.variantId,
    { type: "OWN", warehouseId: input.warehouseId },
    input.session,
  );
  const after = await applyDelta(balance._id, input.delta, 0, input.session);
  if (!after) {
    throw new AppError(
      "CONFLICT",
      "Not enough free stock for that removal (units on hold for customers cannot be removed)",
    );
  }
  await recordMovement(
    {
      variantId: input.variantId,
      balanceId: balance._id,
      type: input.type ?? "ADJUSTMENT",
      deltaOnHand: input.delta,
      onHandAfter: after.onHand,
      reservedAfter: after.reserved,
      reason: input.reason,
      actorId: input.actorId,
      referenceType: input.referenceType,
      referenceId: input.referenceId,
    },
    input.session,
  );
  return {
    balanceId: after._id.toString(),
    onHand: after.onHand,
    reserved: after.reserved,
  };
}

/** Link a supplier to a variant so they may report stock for it. Staff only. */
export async function mapSupplierVariant(
  supplierId: string,
  variantId: string,
  unitCost: number | undefined,
) {
  await connectToDatabase();
  const [supplier, variant] = await Promise.all([
    SupplierModel.exists({ _id: toObjectId(supplierId) }),
    ProductVariantModel.exists({ _id: toObjectId(variantId) }),
  ]);
  if (!supplier) throw new AppError("NOT_FOUND", "Supplier not found");
  if (!variant) throw new AppError("NOT_FOUND", "Variant not found");
  const balance = await ensureBalance(variantId, { type: "SUPPLIER", supplierId });
  if (unitCost !== undefined) {
    await InventoryBalanceModel.updateOne({ _id: balance._id }, { $set: { unitCost } });
  }
  return { balanceId: balance._id.toString() };
}

/**
 * Supplier-reported quantity (absolute, not a delta). Only works on variants already
 * mapped to this supplier, and never below what is already held for customers.
 */
export async function setSupplierStock(input: {
  supplierId: string;
  variantId: string;
  quantity: number;
  actorId?: string;
}) {
  await connectToDatabase();
  if (
    !Number.isInteger(input.quantity) ||
    input.quantity < 0 ||
    input.quantity > 100_000
  ) {
    throw new AppError(
      "VALIDATION_ERROR",
      "Quantity must be a whole number from 0 to 100000",
    );
  }
  const supplier = await SupplierModel.findById(toObjectId(input.supplierId)).lean();
  if (!supplier || supplier.status !== "ACTIVE")
    throw new AppError("FORBIDDEN", "Supplier inactive");
  const key = {
    variantId: toObjectId(input.variantId),
    sourceType: "SUPPLIER" as const,
    locationKey: input.supplierId,
  };
  const before = await InventoryBalanceModel.findOneAndUpdate(
    { ...key, $expr: { $gte: [input.quantity, "$reserved"] } },
    { $set: { onHand: input.quantity, supplierSyncedAt: new Date() } },
    { returnDocument: "before" },
  ).lean();
  if (!before) {
    const exists = await InventoryBalanceModel.exists(key);
    if (!exists)
      throw new AppError("FORBIDDEN", "This product is not assigned to your account");
    throw new AppError(
      "CONFLICT",
      "Quantity is lower than units already held for customers",
    );
  }
  await recordMovement({
    variantId: input.variantId,
    balanceId: before._id,
    type: "SUPPLIER_SYNC",
    deltaOnHand: input.quantity - before.onHand,
    onHandAfter: input.quantity,
    reservedAfter: before.reserved,
    reason: "Supplier stock update",
    actorId: input.actorId,
  });
}

/* ------------------------------------------------------------------ */
/* Availability                                                        */
/* ------------------------------------------------------------------ */

export type { AvailabilityStatus, VariantAvailability } from "./types";
import type { AvailabilityStatus, VariantAvailability } from "./types";

export type VariantAvailabilityDetail = VariantAvailability & {
  own: number;
  supplier: number;
  madeToOrder: boolean;
  policy: FulfillmentPolicy;
};

type Plan = { order: readonly InventorySourceType[]; mto: boolean; leadDays: number };

function planFor(
  policy: FulfillmentPolicy,
  productMto: boolean,
  leadDays?: number | null,
): Plan {
  const order = SOURCE_ORDER[policy];
  const hasMto = order.includes("MADE_TO_ORDER");
  const mto = hasMto && (policy === "MADE_TO_ORDER_ONLY" || productMto);
  return {
    order: order.filter((s) => s !== "MADE_TO_ORDER"),
    mto,
    leadDays: leadDays ?? DEFAULT_MTO_LEAD_DAYS,
  };
}

/** Balances that may currently be sold from: active warehouse, or active supplier with fresh stock. */
async function sellableBalances(
  variantIds: Types.ObjectId[],
  now: Date,
  session?: ClientSession,
) {
  const balances = await InventoryBalanceModel.find(
    { variantId: { $in: variantIds } },
    null,
    {
      session,
    },
  ).lean();
  const whIds = balances.filter((b) => b.sourceType === "OWN").map((b) => b.warehouseId!);
  const supIds = balances
    .filter((b) => b.sourceType === "SUPPLIER")
    .map((b) => b.supplierId!);
  const [warehouses, suppliers] = await Promise.all([
    WarehouseModel.find(
      { _id: { $in: whIds }, status: "ACTIVE" },
      { _id: 1 },
      { session },
    ).lean(),
    SupplierModel.find({ _id: { $in: supIds }, status: "ACTIVE" }, null, {
      session,
    }).lean(),
  ]);
  const okWh = new Set(warehouses.map((w) => String(w._id)));
  const okSup = new Map(suppliers.map((s) => [String(s._id), s]));
  return balances.filter((b) => {
    if (b.sourceType === "OWN") return okWh.has(String(b.warehouseId));
    const sup = okSup.get(String(b.supplierId));
    if (!sup || !b.supplierSyncedAt) return false;
    return (
      now.getTime() - b.supplierSyncedAt.getTime() <= sup.stockFreshnessHours * 3_600_000
    );
  });
}

export async function getAvailabilityDetail(
  variantIds: string[],
  now = new Date(),
): Promise<VariantAvailabilityDetail[]> {
  await connectToDatabase();
  const ids = variantIds.map(toObjectId);
  const variants = await ProductVariantModel.find({ _id: { $in: ids } }).lean();
  const products = await ProductModel.find(
    { _id: { $in: variants.map((v) => v.productId) } },
    { isMadeToOrderAvailable: 1 },
  ).lean();
  const mtoByProduct = new Map(
    products.map((p) => [String(p._id), !!p.isMadeToOrderAvailable]),
  );
  const balances = await sellableBalances(ids, now);

  return variants.map((v) => {
    const plan = planFor(
      v.fulfillmentPolicy,
      mtoByProduct.get(String(v.productId)) ?? false,
      v.productionLeadDays,
    );
    const sum = (src: InventorySourceType) =>
      balances
        .filter((b) => String(b.variantId) === String(v._id) && b.sourceType === src)
        .reduce((n, b) => n + Math.max(0, b.onHand - b.reserved), 0);
    const own = plan.order.includes("OWN") ? sum("OWN") : 0;
    const supplier = plan.order.includes("SUPPLIER") ? sum("SUPPLIER") : 0;
    const stock = own + supplier;
    let status: AvailabilityStatus;
    if (stock > LOW_STOCK_UNITS) status = "IN_STOCK";
    else if (stock > 0) status = "LOW_STOCK";
    else if (plan.mto) status = "MADE_TO_ORDER";
    else status = "OUT_OF_STOCK";
    const purchasable = status !== "OUT_OF_STOCK";
    return {
      variantId: String(v._id),
      status,
      purchasable,
      maxQuantity: !purchasable
        ? 0
        : Math.min(
            MAX_PER_LINE,
            stock > 0 ? stock + (plan.mto ? MAX_PER_LINE : 0) : MAX_PER_LINE,
          ),
      leadDays: status === "MADE_TO_ORDER" ? plan.leadDays : undefined,
      own,
      supplier,
      madeToOrder: plan.mto,
      policy: v.fulfillmentPolicy,
    };
  });
}

/** Customer-safe view: no raw counts, no supplier information. */
export async function getPublicAvailability(
  variantIds: string[],
): Promise<VariantAvailability[]> {
  const detail = await getAvailabilityDetail(variantIds);
  return detail.map(({ variantId, status, purchasable, maxQuantity, leadDays }) => ({
    variantId,
    status,
    purchasable,
    maxQuantity,
    leadDays,
  }));
}

/* ------------------------------------------------------------------ */
/* Reservations                                                        */
/* ------------------------------------------------------------------ */

export type ReservationDTO = {
  id: string;
  variantId: string;
  sourceType: InventorySourceType;
  quantity: number;
  expiresAt: Date;
  leadDays?: number;
};

type ReserveInput = {
  items: { variantId: string; quantity: number }[];
  referenceType: string;
  referenceId: string;
  ttlMinutes?: number;
  idempotencyKey?: string;
  now?: Date;
};

const toDTO = (r: {
  _id: Types.ObjectId;
  variantId: Types.ObjectId;
  sourceType: InventorySourceType;
  quantity: number;
  expiresAt: Date;
  leadDays?: number | null;
}): ReservationDTO => ({
  id: String(r._id),
  variantId: String(r.variantId),
  sourceType: r.sourceType,
  quantity: r.quantity,
  expiresAt: r.expiresAt,
  leadDays: r.leadDays ?? undefined,
});

/**
 * Hold stock for every line, all or nothing. Runs in one transaction: if any line cannot be
 * fully covered, nothing is held. Concurrent buyers of the last unit cannot both succeed:
 * each hold is a conditional atomic update, and a transaction conflict simply retries.
 */
export async function reserveStock(input: ReserveInput): Promise<ReservationDTO[]> {
  await connectToDatabase();
  const now = input.now ?? new Date();

  if (input.idempotencyKey) {
    const existing = await InventoryReservationModel.find({
      idempotencyKey: input.idempotencyKey,
      status: "ACTIVE",
    }).lean();
    if (existing.length > 0) return existing.map(toDTO);
  }

  const merged = new Map<string, number>();
  for (const i of input.items) {
    if (!Number.isInteger(i.quantity) || i.quantity < 1 || i.quantity > MAX_PER_LINE) {
      throw new AppError("VALIDATION_ERROR", `Quantity must be 1 to ${MAX_PER_LINE}`);
    }
    merged.set(i.variantId, (merged.get(i.variantId) ?? 0) + i.quantity);
  }
  if (merged.size === 0) throw new AppError("VALIDATION_ERROR", "Nothing to reserve");
  const expiresAt = new Date(
    now.getTime() + (input.ttlMinutes ?? DEFAULT_RESERVATION_MINUTES) * 60_000,
  );

  try {
    return await mongoose.connection.transaction(async (session) => {
      const ids = [...merged.keys()].map(toObjectId);
      const variants = await ProductVariantModel.find(
        { _id: { $in: ids }, status: "ACTIVE" },
        null,
        {
          session,
        },
      ).lean();
      if (variants.length !== ids.length) {
        throw new AppError("NOT_FOUND", "An item in your bag is no longer available");
      }
      const products = await ProductModel.find(
        { _id: { $in: variants.map((v) => v.productId) }, status: "PUBLISHED" },
        { isMadeToOrderAvailable: 1 },
        { session },
      ).lean();
      const productById = new Map(products.map((p) => [String(p._id), p]));
      const balances = await sellableBalances(ids, now, session);
      const out: ReservationDTO[] = [];

      for (const v of variants) {
        const product = productById.get(String(v.productId));
        if (!product) throw new AppError("NOT_FOUND", `${v.sku} is no longer available`);
        const plan = planFor(
          v.fulfillmentPolicy,
          !!product.isMadeToOrderAvailable,
          v.productionLeadDays,
        );
        let remaining = merged.get(String(v._id))!;

        for (const source of plan.order) {
          const candidates = balances
            .filter(
              (b) => String(b.variantId) === String(v._id) && b.sourceType === source,
            )
            .sort((a, b) => b.onHand - b.reserved - (a.onHand - a.reserved));
          for (const b of candidates) {
            if (remaining === 0) break;
            const take = Math.min(remaining, b.onHand - b.reserved);
            if (take <= 0) continue;
            const after = await applyDelta(b._id, 0, take, session);
            if (!after) continue; // changed under us: skip, shortfall is reported below
            const [doc] = await InventoryReservationModel.create(
              [
                {
                  variantId: v._id,
                  sourceType: source,
                  balanceId: b._id,
                  supplierId: b.supplierId,
                  quantity: take,
                  expiresAt,
                  referenceType: input.referenceType,
                  referenceId: input.referenceId,
                  idempotencyKey: input.idempotencyKey,
                },
              ],
              { session },
            );
            await recordMovement(
              {
                variantId: v._id,
                balanceId: b._id,
                type: "RESERVE",
                deltaReserved: take,
                onHandAfter: after.onHand,
                reservedAfter: after.reserved,
                referenceType: input.referenceType,
                referenceId: input.referenceId,
              },
              session,
            );
            out.push(toDTO(doc!));
            remaining -= take;
          }
        }

        if (remaining > 0 && plan.mto) {
          const [doc] = await InventoryReservationModel.create(
            [
              {
                variantId: v._id,
                sourceType: "MADE_TO_ORDER",
                quantity: remaining,
                expiresAt,
                leadDays: plan.leadDays,
                referenceType: input.referenceType,
                referenceId: input.referenceId,
                idempotencyKey: input.idempotencyKey,
              },
            ],
            { session },
          );
          out.push(toDTO(doc!));
          remaining = 0;
        }

        if (remaining > 0) {
          throw new AppError("CONFLICT", `Only some of ${v.sku} is available`, {
            variantId: String(v._id),
            sku: v.sku,
            short: remaining,
          });
        }
      }
      return out;
    });
  } catch (e) {
    // A retried duplicate request lost the unique-key race: return what the winner reserved.
    if (input.idempotencyKey && (e as { code?: number }).code === 11000) {
      const existing = await InventoryReservationModel.find({
        idempotencyKey: input.idempotencyKey,
        status: "ACTIVE",
      }).lean();
      if (existing.length > 0) return existing.map(toDTO);
    }
    throw e;
  }
}

type Settle = { referenceType: string; referenceId: string } | { ids: string[] };

async function settle(
  target: Settle,
  to: "RELEASED" | "EXPIRED" | "COMMITTED",
  extra: { reason?: string; actorId?: string; now?: Date } = {},
) {
  await connectToDatabase();
  const filter =
    "ids" in target
      ? { _id: { $in: target.ids.map(toObjectId) }, status: "ACTIVE" as const }
      : {
          referenceType: target.referenceType,
          referenceId: target.referenceId,
          status: "ACTIVE" as const,
        };
  const found = await InventoryReservationModel.find(filter).lean();
  let settled = 0;
  for (const r of found) {
    await mongoose.connection.transaction(async (session) => {
      // The status flip is the lock: a second caller gets null and does nothing,
      // so a double release/commit can never decrement twice.
      const flipped = await InventoryReservationModel.findOneAndUpdate(
        { _id: r._id, status: "ACTIVE" },
        { $set: { status: to, settledAt: extra.now ?? new Date() } },
        { session },
      ).lean();
      if (!flipped) return;
      settled++;
      if (!r.balanceId) {
        if (to === "COMMITTED") {
          const lead = r.leadDays ?? DEFAULT_MTO_LEAD_DAYS;
          await ProductionOrderModel.create(
            [
              {
                variantId: r.variantId,
                reservationId: r._id,
                quantity: r.quantity,
                leadDays: lead,
                dueDate: new Date(
                  (extra.now ?? new Date()).getTime() + lead * 86_400_000,
                ),
                referenceType: r.referenceType,
                referenceId: r.referenceId,
                history: [{ status: "REQUESTED", by: extra.actorId }],
              },
            ],
            { session },
          );
        }
        return;
      }
      const committed = to === "COMMITTED";
      const after = await applyDelta(
        r.balanceId,
        committed ? -r.quantity : 0,
        -r.quantity,
        session,
      );
      if (!after) throw new AppError("INTERNAL_ERROR", "Stock counters out of step");
      await recordMovement(
        {
          variantId: r.variantId,
          balanceId: r.balanceId,
          type: committed ? "COMMIT" : "RELEASE",
          deltaOnHand: committed ? -r.quantity : 0,
          deltaReserved: -r.quantity,
          onHandAfter: after.onHand,
          reservedAfter: after.reserved,
          reason: extra.reason ?? (to === "EXPIRED" ? "Hold expired" : undefined),
          actorId: extra.actorId,
          referenceType: r.referenceType,
          referenceId: r.referenceId,
        },
        session,
      );
    });
  }
  return settled;
}

/** Give held stock back (cart abandoned, checkout cancelled, payment failed). Safe to call twice. */
export const releaseReservations = (target: Settle, reason?: string) =>
  settle(target, "RELEASED", { reason });

/** Stock is sold: units leave onHand and the hold ends. Made-to-order holds open a production job. */
export const commitReservations = (target: Settle, actorId?: string) =>
  settle(target, "COMMITTED", { actorId, reason: "Sold" });

/** Sweep holds past their expiry. Run on a schedule (BullMQ in Milestone 8, or a cron hitting the API). */
export async function expireReservations(now = new Date(), limit = 500) {
  await connectToDatabase();
  const stale = await InventoryReservationModel.find(
    { status: "ACTIVE", expiresAt: { $lte: now } },
    { _id: 1 },
  )
    .limit(limit)
    .lean();
  if (stale.length === 0) return 0;
  return settle({ ids: stale.map((s) => String(s._id)) }, "EXPIRED", { now });
}

/**
 * Point a customer's checkout holds at the order they became, and give the customer
 * time to pay. Only live holds move.
 */
export async function reassignReservations(
  from: { referenceType: string; referenceId: string },
  to: { referenceType: string; referenceId: string },
  extendMinutes: number,
  now = new Date(),
) {
  await connectToDatabase();
  const r = await InventoryReservationModel.updateMany(
    { ...from, status: "ACTIVE" },
    {
      $set: {
        referenceType: to.referenceType,
        referenceId: to.referenceId,
        expiresAt: new Date(now.getTime() + extendMinutes * 60_000),
      },
    },
  );
  return r.modifiedCount;
}

/** Keep live holds alive (used right before confirming, so the sweeper can never free sold stock). */
export async function extendReservations(
  target: { referenceType: string; referenceId: string },
  minutes: number,
  now = new Date(),
) {
  await connectToDatabase();
  await InventoryReservationModel.updateMany(
    { ...target, status: "ACTIVE" },
    { $set: { expiresAt: new Date(now.getTime() + minutes * 60_000) } },
  );
}

/**
 * A sold order was cancelled before it shipped: put every unit back and close any
 * made-to-order job. Each reservation flips COMMITTED -> RETURNED exactly once.
 */
export async function restockCommitted(
  target: { referenceType: string; referenceId: string },
  actorId?: string,
  reason = "Order cancelled",
) {
  await connectToDatabase();
  const found = await InventoryReservationModel.find({
    ...target,
    status: "COMMITTED",
  }).lean();
  let restocked = 0;
  for (const r of found) {
    await mongoose.connection.transaction(async (session) => {
      const flipped = await InventoryReservationModel.findOneAndUpdate(
        { _id: r._id, status: "COMMITTED" },
        { $set: { status: "RETURNED", settledAt: new Date() } },
        { session },
      ).lean();
      if (!flipped) return;
      restocked++;
      if (!r.balanceId) {
        await ProductionOrderModel.updateMany(
          { reservationId: r._id, status: { $in: ["REQUESTED", "IN_PRODUCTION"] } },
          {
            $set: { status: "CANCELLED" },
            $push: { history: { status: "CANCELLED", at: new Date() } },
          },
          { session },
        );
        return;
      }
      const after = await applyDelta(r.balanceId, r.quantity, 0, session);
      if (!after) throw new AppError("INTERNAL_ERROR", "Could not restock");
      await recordMovement(
        {
          variantId: r.variantId,
          balanceId: r.balanceId,
          type: "RECEIPT",
          deltaOnHand: r.quantity,
          onHandAfter: after.onHand,
          reservedAfter: after.reserved,
          reason,
          actorId,
          referenceType: r.referenceType,
          referenceId: r.referenceId,
        },
        session,
      );
    });
  }
  return restocked;
}

/** A returned parcel arrived back in good condition: add these units back to the shelf. */
export async function restockUnits(input: {
  referenceType: string;
  referenceId: string;
  variantId: string;
  quantity: number;
  actorId?: string;
  reason: string;
}) {
  await connectToDatabase();
  const reservations = await InventoryReservationModel.find({
    referenceType: input.referenceType,
    referenceId: input.referenceId,
    variantId: toObjectId(input.variantId),
    status: { $in: ["COMMITTED", "RETURNED"] },
    balanceId: { $exists: true, $ne: null },
  }).lean();
  let left = input.quantity;
  for (const r of reservations) {
    if (left <= 0) break;
    const take = Math.min(left, r.quantity);
    const after = await applyDelta(r.balanceId!, take, 0);
    if (!after) continue;
    await recordMovement({
      variantId: r.variantId,
      balanceId: r.balanceId!,
      type: "RECEIPT",
      deltaOnHand: take,
      onHandAfter: after.onHand,
      reservedAfter: after.reserved,
      reason: input.reason,
      actorId: input.actorId,
      referenceType: input.referenceType,
      referenceId: input.referenceId,
    });
    left -= take;
  }
  return input.quantity - left;
}
