import "server-only";
import { AppError } from "@/lib/api/errors";
import { connectToDatabase } from "@/lib/db/mongoose";
import { OrderModel, ReturnRequestModel } from "@/models";
import { toObjectId } from "@/modules/catalogue/catalogue.service";
import { restockUnits } from "@/modules/inventory/inventory.service";
import { ORDER_POLICY, type RETURN_REASONS, type ReturnStatus } from "./constants";
import { notifyReturn } from "@/modules/notifications/events";
import { refundOrder } from "./refund.service";

type ReturnItemInput = {
  itemId: string;
  quantity: number;
  reason: (typeof RETURN_REASONS)[number];
  comment?: string;
};

const OPEN = ["REQUESTED", "APPROVED", "RECEIVED"] as const;

/** Customer asks to return delivered items, within the window and never more than they bought. */
export async function requestReturn(
  userId: string,
  orderNumber: string,
  items: ReturnItemInput[],
  now = new Date(),
  opts: { requestType?: "RETURN" | "EXCHANGE"; exchangeSize?: string } = {},
) {
  await connectToDatabase();
  const order = await OrderModel.findOne({
    orderNumber,
    userId: toObjectId(userId),
  }).lean();
  if (!order) throw new AppError("NOT_FOUND", "Order not found");
  if (order.status !== "DELIVERED" || !order.deliveredAt) {
    throw new AppError(
      "CONFLICT",
      "You can return items once the order has been delivered",
    );
  }
  const deadline =
    order.deliveredAt.getTime() + ORDER_POLICY.returnWindowDays * 86_400_000;
  if (now.getTime() > deadline) {
    throw new AppError(
      "CONFLICT",
      `Returns are accepted within ${ORDER_POLICY.returnWindowDays} days of delivery`,
    );
  }

  const open = await ReturnRequestModel.find({
    orderId: order._id,
    status: { $in: [...OPEN] },
  }).lean();
  const asked = new Map<string, number>();
  for (const r of open)
    for (const i of r.items)
      asked.set(String(i.itemId), (asked.get(String(i.itemId)) ?? 0) + i.quantity);

  const lines = items.map((req) => {
    const item = order.items.find((i) => String(i._id) === req.itemId);
    if (!item) throw new AppError("VALIDATION_ERROR", "That item is not in this order");
    const left =
      item.quantity - (item.returnedQuantity ?? 0) - (asked.get(req.itemId) ?? 0);
    if (req.quantity > left)
      throw new AppError(
        "CONFLICT",
        `You can return up to ${Math.max(0, left)} of ${item.name}`,
      );
    return {
      itemId: item._id,
      variantId: item.variantId,
      quantity: req.quantity,
      reason: req.reason,
      comment: req.comment,
    };
  });
  const doc = await ReturnRequestModel.create({
    orderId: order._id,
    userId: order.userId,
    items: lines,
    requestType: opts.requestType ?? "RETURN",
    exchangeSize: opts.exchangeSize,
  });
  return doc.toObject();
}

async function transition(
  id: string,
  from: ReturnStatus[],
  patch: Record<string, unknown>,
) {
  const r = await ReturnRequestModel.findOneAndUpdate(
    { _id: toObjectId(id), status: { $in: from } },
    { $set: patch },
    { returnDocument: "after" },
  ).lean();
  if (!r)
    throw new AppError(
      "CONFLICT",
      `This return is not in a state that allows that (needs ${from.join(" or ")})`,
    );
  return r;
}

export async function approveReturn(id: string, note?: string) {
  await connectToDatabase();
  const r = await transition(id, ["REQUESTED"], { status: "APPROVED", staffNote: note });
  void notifyReturn(String(r.orderId), id, "APPROVED", note);
  return r;
}
export async function rejectReturn(id: string, note: string) {
  await connectToDatabase();
  const r = await transition(id, ["REQUESTED"], { status: "REJECTED", staffNote: note });
  void notifyReturn(String(r.orderId), id, "REJECTED", note);
  return r;
}

/**
 * The parcel is back. Refund exactly the returned items' paid amounts (shipping is not
 * refunded for a normal return), optionally put the units back on the shelf, and close the return.
 * Receiving twice cannot refund twice: the status flip and the refund key both guard it.
 */
export async function receiveReturn(
  id: string,
  opts: { restock: boolean },
  actorId?: string,
) {
  await connectToDatabase();
  const ret = await transition(id, ["APPROVED"], {
    status: "RECEIVED",
    restock: opts.restock,
  });
  const order = await OrderModel.findById(ret.orderId).lean();
  if (!order) throw new AppError("NOT_FOUND", "Order not found");

  let amount = 0;
  for (const line of ret.items) {
    const item = order.items.find((i) => String(i._id) === String(line.itemId))!;
    // Pro-rata share of what was actually paid for this line, rounded down so we never over-refund.
    amount += Math.floor((item.net * line.quantity) / item.quantity);
  }
  // Never refund past what is still refundable (earlier partial refunds, cancellations).
  const refundable = (order.pricing?.total ?? 0) - order.amountRefunded;
  amount = Math.min(amount, refundable);

  let refundStatus: string | undefined;
  if (amount > 0) {
    const refund = await refundOrder({
      orderId: String(order._id),
      amount,
      reason: "Return received",
      idempotencyKey: `return:${id}`,
      returnId: id,
      actorId,
    });
    refundStatus = refund.status;
  }
  for (const line of ret.items) {
    await OrderModel.updateOne(
      { _id: order._id, items: { $elemMatch: { _id: line.itemId } } },
      { $inc: { "items.$.returnedQuantity": line.quantity } },
    );
    if (opts.restock) {
      await restockUnits({
        referenceType: "order",
        referenceId: order.orderNumber,
        variantId: String(line.variantId),
        quantity: line.quantity,
        actorId,
        reason: `Return received for ${order.orderNumber}`,
      });
    }
  }
  const final = refundStatus === "FAILED" ? "RECEIVED" : "REFUNDED";
  await ReturnRequestModel.updateOne(
    { _id: ret._id },
    { $set: { status: final, refundAmount: amount } },
  );
  return { ...ret, status: final, refundAmount: amount };
}

export async function listReturns(opts: { status?: string; userId?: string } = {}) {
  await connectToDatabase();
  const filter: Record<string, unknown> = {};
  if (opts.status) filter.status = opts.status;
  if (opts.userId) filter.userId = toObjectId(opts.userId);
  return ReturnRequestModel.find(filter).sort({ createdAt: -1 }).limit(100).lean();
}
