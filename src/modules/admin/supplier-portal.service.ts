import "server-only";
import { z } from "zod";
import { AppError } from "@/lib/api/errors";
import { connectToDatabase } from "@/lib/db/mongoose";
import { PurchaseOrderModel, SupplierModel, UserModel, WarehouseModel } from "@/models";
import { toObjectId } from "@/modules/catalogue/catalogue.service";

export const dispatchSchema = z.object({
  carrier: z.string().trim().min(2).max(60),
  awb: z.string().trim().min(3).max(60),
  note: z.string().trim().max(300).optional(),
});

/**
 * Purchase orders for ONE supplier, taken from the signed-in account. Drafts are internal
 * and never shown. A supplier id coming from the request is never used.
 */
export async function listSupplierOrders(supplierId: string) {
  await connectToDatabase();
  const [supplier, rows, warehouses] = await Promise.all([
    SupplierModel.findById(toObjectId(supplierId)).lean(),
    PurchaseOrderModel.find({
      supplierId: toObjectId(supplierId),
      status: { $ne: "DRAFT" },
    })
      .sort({ createdAt: -1 })
      .limit(100)
      .lean(),
    WarehouseModel.find().lean(),
  ]);
  const wh = new Map(warehouses.map((w) => [String(w._id), w.name]));
  return {
    supplierName: supplier?.name ?? "",
    orders: rows.map((p) => ({
      id: String(p._id),
      poNumber: p.poNumber,
      status: p.status,
      sentAt: p.sentAt,
      deliverTo: wh.get(String(p.warehouseId)) ?? "",
      notes: p.notes ?? undefined,
      dispatch: p.dispatch
        ? {
            carrier: p.dispatch.carrier ?? undefined,
            awb: p.dispatch.awb ?? undefined,
            at: p.dispatch.at ?? undefined,
            note: p.dispatch.note ?? undefined,
          }
        : null,
      lines: p.lines.map((l) => ({
        sku: l.sku,
        quantity: l.quantity,
        received: l.receivedQuantity ?? 0,
      })),
    })),
  };
}

/** The supplier tells us the goods are on their way. Only their own, sent, not-yet-dispatched orders. */
export async function markDispatched(
  supplierId: string,
  poId: string,
  input: z.infer<typeof dispatchSchema>,
) {
  await connectToDatabase();
  const r = await PurchaseOrderModel.findOneAndUpdate(
    {
      _id: toObjectId(poId),
      supplierId: toObjectId(supplierId),
      status: "SENT",
      dispatch: { $exists: false },
    },
    { $set: { dispatch: { ...input, at: new Date() } } },
    { returnDocument: "after" },
  ).lean();
  if (!r) {
    // Same answer whether it is someone else's order or just not dispatchable: no probing.
    throw new AppError(
      "NOT_FOUND",
      "Order not found, or it can no longer be marked as dispatched",
    );
  }
  return { poNumber: r.poNumber };
}

/** The supplier a signed-in supplier account belongs to (taken from the account, never the request). */
export async function supplierIdForUser(userId: string) {
  await connectToDatabase();
  const u = await UserModel.findOne(
    { _id: toObjectId(userId), accountType: "SUPPLIER" },
    { supplierId: 1 },
  ).lean();
  if (!u?.supplierId)
    throw new AppError("FORBIDDEN", "This supplier account is not linked to a supplier");
  return String(u.supplierId);
}
