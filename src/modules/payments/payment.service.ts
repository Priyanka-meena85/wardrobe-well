import "server-only";
import { getServerEnv } from "@/config/env";
import { AppError } from "@/lib/api/errors";
import { connectToDatabase } from "@/lib/db/mongoose";
import { OrderModel, PaymentModel, RefundModel, WebhookEventModel } from "@/models";
import { toObjectId } from "@/modules/catalogue/catalogue.service";
import { confirmOrder } from "@/modules/orders/order.service";
import { refundOrder } from "@/modules/orders/refund.service";
import { getPaymentGateway, requirePaymentGateway } from "./gateway";
import { verifyCheckoutSignature, verifyWebhookSignature } from "./signatures";

export type CaptureOutcome =
  | "CONFIRMED"
  | "ALREADY_CONFIRMED"
  | "REFUNDED_LATE"
  | "AMOUNT_MISMATCH"
  | "UNKNOWN_ORDER";

/**
 * A payment was captured at the provider. Shared by the browser callback and the webhook,
 * which can both arrive, in either order, any number of times.
 */
export async function recordCapture(input: {
  providerOrderId: string;
  providerPaymentId: string;
  amount?: number;
}): Promise<CaptureOutcome> {
  await connectToDatabase();
  const payment = await PaymentModel.findOne({
    provider: "RAZORPAY",
    providerOrderId: input.providerOrderId,
  }).lean();
  if (!payment) return "UNKNOWN_ORDER";
  if (input.amount !== undefined && input.amount !== payment.amount) {
    // Never confirm an order the customer under-paid. Staff reviews it.
    await OrderModel.updateOne(
      { _id: payment.orderId },
      {
        $push: {
          timeline: {
            status: "PAYMENT_MISMATCH",
            at: new Date(),
            note: `Provider captured ${input.amount}, expected ${payment.amount}`,
          },
        },
      },
    );
    return "AMOUNT_MISMATCH";
  }

  // Exactly one caller moves CREATED -> CAPTURED; the rest find it done.
  const first = await PaymentModel.findOneAndUpdate(
    { _id: payment._id, status: { $in: ["CREATED", "FAILED"] } },
    {
      $set: {
        status: "CAPTURED",
        providerPaymentId: input.providerPaymentId,
        capturedAt: new Date(),
      },
      $unset: { failureReason: 1 },
    },
  ).lean();

  const order = await OrderModel.findById(payment.orderId).lean();
  if (!order) return "UNKNOWN_ORDER";

  if (order.status === "CANCELLED") {
    // Paid after we gave up (window expired or customer cancelled): give the money back.
    if (first) {
      await OrderModel.updateOne({ _id: order._id }, { $set: { paymentStatus: "PAID" } });
      await refundOrder({
        orderId: String(order._id),
        amount: order.pricing!.total! - order.amountRefunded,
        reason: "Payment arrived after the order was cancelled",
        idempotencyKey: `late:${order.orderNumber}`,
      });
    }
    return "REFUNDED_LATE";
  }
  if (order.status === "PENDING_PAYMENT") {
    await confirmOrder(String(order._id));
    return "CONFIRMED";
  }
  await confirmOrder(String(order._id)); // heals a half-finished confirmation
  return "ALREADY_CONFIRMED";
}

/** Browser callback after checkout: prove the payment with the signed response. */
export async function verifyBrowserPayment(
  userId: string,
  input: {
    orderNumber: string;
    providerOrderId: string;
    providerPaymentId: string;
    signature: string;
  },
) {
  await connectToDatabase();
  const order = await OrderModel.findOne({
    orderNumber: input.orderNumber,
    userId: toObjectId(userId),
  }).lean();
  if (!order) throw new AppError("NOT_FOUND", "Order not found");
  const payment = await PaymentModel.findOne({
    orderId: order._id,
    provider: "RAZORPAY",
  }).lean();
  // The provider order id must be the one WE created for THIS order.
  if (!payment || payment.providerOrderId !== input.providerOrderId) {
    throw new AppError("VALIDATION_ERROR", "Payment does not match this order");
  }
  const gateway = requirePaymentGateway();
  if (
    !verifyCheckoutSignature(
      input.providerOrderId,
      input.providerPaymentId,
      input.signature,
      gateway.signingSecret,
    )
  ) {
    throw new AppError("VALIDATION_ERROR", "Payment could not be verified");
  }
  const outcome = await recordCapture({
    providerOrderId: input.providerOrderId,
    providerPaymentId: input.providerPaymentId,
  });
  return { outcome };
}

/** The customer closed or failed checkout: note it; the order stays open until its window ends. */
export async function recordPaymentFailure(providerOrderId: string, reason: string) {
  await connectToDatabase();
  await PaymentModel.updateOne(
    { provider: "RAZORPAY", providerOrderId, status: "CREATED" },
    { $set: { status: "FAILED", failureReason: reason.slice(0, 300) } },
  );
}

function webhookSecret(): string | undefined {
  const gateway = getPaymentGateway();
  if (gateway?.name === "MOCK") return "mock-webhook-secret";
  return getServerEnv().RAZORPAY_WEBHOOK_SECRET;
}

type WebhookPayload = {
  event?: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
        amount?: number;
        error_description?: string;
      };
    };
    refund?: { entity?: { id?: string; payment_id?: string; status?: string } };
  };
};

/**
 * Razorpay webhook. The signature covers the exact raw body, so it must be verified before
 * the body is parsed. Each event id is processed at most once to completion; a replay after
 * success is acknowledged and ignored, a replay after a crash is retried.
 */
export async function handleRazorpayWebhook(
  rawBody: string,
  signature: string | null,
  eventId: string | null,
) {
  const secret = webhookSecret();
  if (!secret) throw new AppError("CONFLICT", "Webhooks are not configured");
  if (!signature || !verifyWebhookSignature(rawBody, signature, secret)) {
    throw new AppError("UNAUTHENTICATED", "Invalid webhook signature");
  }
  if (!eventId) throw new AppError("VALIDATION_ERROR", "Missing event id");
  let body: WebhookPayload;
  try {
    body = JSON.parse(rawBody) as WebhookPayload;
  } catch {
    throw new AppError("VALIDATION_ERROR", "Malformed webhook body");
  }

  await connectToDatabase();
  try {
    await WebhookEventModel.create({ provider: "RAZORPAY", eventId, type: body.event });
  } catch (e) {
    if ((e as { code?: number }).code !== 11000) throw e;
    const seen = (await WebhookEventModel.findOne({
      provider: "RAZORPAY",
      eventId,
    }).lean()) as { processedAt?: Date } | null;
    if (seen?.processedAt) return { duplicate: true, outcome: "ignored" };
    // A previous attempt crashed before finishing: fall through and process again (all steps are idempotent).
  }

  let outcome = "ignored";
  const pay = body.payload?.payment?.entity;
  if (body.event === "payment.captured" && pay?.order_id && pay.id) {
    outcome = await recordCapture({
      providerOrderId: pay.order_id,
      providerPaymentId: pay.id,
      amount: pay.amount,
    });
  } else if (body.event === "payment.failed" && pay?.order_id) {
    await recordPaymentFailure(pay.order_id, pay.error_description ?? "Payment failed");
    outcome = "failure recorded";
  } else if (body.event === "refund.processed" && body.payload?.refund?.entity?.id) {
    const ref = body.payload.refund.entity;
    await RefundModel.updateOne(
      { providerRefundId: ref.id },
      { $set: { status: "PROCESSED" } },
    );
    outcome = "refund processed";
  }
  await WebhookEventModel.updateOne(
    { provider: "RAZORPAY", eventId },
    { $set: { processedAt: new Date(), outcome } },
  );
  return { duplicate: false, outcome };
}
