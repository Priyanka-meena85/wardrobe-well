import "server-only";
import { AppError } from "@/lib/api/errors";
import { connectToDatabase } from "@/lib/db/mongoose";
import { OrderModel, PaymentModel, RefundModel } from "@/models";
import { toObjectId } from "@/modules/catalogue/catalogue.service";
import { notifyRefund } from "@/modules/notifications/events";
import { getPaymentGateway } from "@/modules/payments/gateway";

export type RefundInput = {
  orderId: string;
  amount: number;
  reason: string;
  /** Same key twice never refunds twice. */
  idempotencyKey: string;
  returnId?: string;
  actorId?: string;
};

/**
 * Refund part or all of an order. The refundable amount is claimed with one conditional
 * update BEFORE money moves, so two simultaneous refunds can never exceed what was paid.
 * Online payments go through the gateway; COD refunds are recorded for staff to pay out.
 */
export async function refundOrder(input: RefundInput) {
  await connectToDatabase();
  if (!Number.isInteger(input.amount) || input.amount < 1) {
    throw new AppError(
      "VALIDATION_ERROR",
      "Refund amount must be a positive whole number of paise",
    );
  }
  const prior = await RefundModel.findOne({
    idempotencyKey: input.idempotencyKey,
  }).lean();
  if (prior) return prior;

  const orderId = toObjectId(input.orderId);
  const order = await OrderModel.findById(orderId).lean();
  if (!order) throw new AppError("NOT_FOUND", "Order not found");
  const total = order.pricing?.total ?? 0;

  const payment = await PaymentModel.findOne({ orderId }).lean();
  const online = order.paymentMethod === "ONLINE";
  if (online && (!payment || payment.status !== "CAPTURED")) {
    throw new AppError("CONFLICT", "There is no captured payment to refund");
  }
  if (!online && order.paymentStatus !== "COD_COLLECTED") {
    throw new AppError(
      "CONFLICT",
      "Cash on delivery orders can be refunded only after the cash was collected",
    );
  }

  // Claim the amount atomically; fails if it would exceed the total.
  const claimed = await OrderModel.findOneAndUpdate(
    {
      _id: orderId,
      $expr: { $lte: [{ $add: ["$amountRefunded", input.amount] }, "$pricing.total"] },
    },
    { $inc: { amountRefunded: input.amount } },
    { returnDocument: "after" },
  ).lean();
  if (!claimed) {
    throw new AppError("CONFLICT", "Refund is more than the amount still refundable", {
      refundable: Math.max(0, total - order.amountRefunded),
    });
  }

  let refund;
  try {
    refund = await RefundModel.create({
      orderId,
      paymentId: payment?._id,
      amount: input.amount,
      reason: input.reason,
      idempotencyKey: input.idempotencyKey,
      returnId: input.returnId ? toObjectId(input.returnId) : undefined,
      createdBy: input.actorId ? toObjectId(input.actorId) : undefined,
    });
  } catch (e) {
    await OrderModel.updateOne(
      { _id: orderId },
      { $inc: { amountRefunded: -input.amount } },
    );
    if ((e as { code?: number }).code === 11000) {
      return (await RefundModel.findOne({
        idempotencyKey: input.idempotencyKey,
      }).lean())!;
    }
    throw e;
  }

  const paymentStatus =
    claimed.amountRefunded >= total ? "REFUNDED" : "PARTIALLY_REFUNDED";
  if (!online) {
    // Staff pays the customer out and marks it processed.
    await OrderModel.updateOne({ _id: orderId }, { $set: { paymentStatus } });
    void notifyRefund(input.orderId, String(refund._id), input.amount);
    return refund.toObject();
  }

  const gateway = getPaymentGateway();
  try {
    if (!gateway) throw new AppError("CONFLICT", "Payment provider is not configured");
    const r = await gateway.refund({
      providerPaymentId: payment!.providerPaymentId!,
      amount: input.amount,
      receipt: String(refund._id),
    });
    await RefundModel.updateOne(
      { _id: refund._id },
      { $set: { status: r.status, providerRefundId: r.providerRefundId } },
    );
    await OrderModel.updateOne({ _id: orderId }, { $set: { paymentStatus } });
    void notifyRefund(input.orderId, String(refund._id), input.amount);
    return {
      ...refund.toObject(),
      status: r.status,
      providerRefundId: r.providerRefundId,
    };
  } catch {
    // Money did not move: give the amount back so staff can retry, and keep the record.
    await OrderModel.updateOne(
      { _id: orderId },
      { $inc: { amountRefunded: -input.amount } },
    );
    await RefundModel.updateOne({ _id: refund._id }, { $set: { status: "FAILED" } });
    return { ...refund.toObject(), status: "FAILED" as const };
  }
}

/** Retry a refund that failed at the provider. Claims the amount again, atomically. */
export async function retryRefund(refundId: string, actorId?: string) {
  await connectToDatabase();
  const failed = await RefundModel.findOne({
    _id: toObjectId(refundId),
    status: "FAILED",
  }).lean();
  if (!failed) throw new AppError("CONFLICT", "Only failed refunds can be retried");
  // Retire the failed row (frees its key) in one guarded update, so two retries cannot both proceed.
  const retired = await RefundModel.updateOne(
    { _id: failed._id, status: "FAILED", idempotencyKey: failed.idempotencyKey },
    { $set: { idempotencyKey: `${failed.idempotencyKey}:retired:${Date.now()}` } },
  );
  if (retired.modifiedCount !== 1)
    throw new AppError("CONFLICT", "This refund is already being retried");
  return refundOrder({
    orderId: String(failed.orderId),
    amount: failed.amount,
    reason: failed.reason ?? "Retry",
    idempotencyKey: failed.idempotencyKey,
    returnId: failed.returnId ? String(failed.returnId) : undefined,
    actorId,
  });
}

/** Staff confirms a COD refund was paid out (e.g. bank transfer reference). */
export async function markRefundPaidManually(refundId: string) {
  await connectToDatabase();
  const r = await RefundModel.findOneAndUpdate(
    { _id: toObjectId(refundId), status: "PENDING" },
    { $set: { status: "PROCESSED" } },
    { returnDocument: "after" },
  ).lean();
  if (!r) throw new AppError("CONFLICT", "Only pending refunds can be marked paid");
  return r;
}

export async function listRefunds(orderId: string) {
  await connectToDatabase();
  return RefundModel.find({ orderId: toObjectId(orderId) })
    .sort({ createdAt: -1 })
    .lean();
}
