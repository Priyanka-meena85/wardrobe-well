import "server-only";
import { AppError } from "@/lib/api/errors";
import { connectToDatabase } from "@/lib/db/mongoose";
import {
  AddressModel,
  CartModel,
  nextSequence,
  OrderModel,
  PaymentModel,
  ProductionOrderModel,
  ProductVariantModel,
  type Order,
} from "@/models";
import { toObjectId } from "@/modules/catalogue/catalogue.service";
import { buildCartView, getOrCreateCart } from "@/modules/cart/cart.service";
import { reserveForCheckout } from "@/modules/cart/checkout.service";
import {
  commitReservations,
  extendReservations,
  reassignReservations,
  releaseReservations,
  restockCommitted,
} from "@/modules/inventory/inventory.service";
import { getPaymentGateway, requirePaymentGateway } from "@/modules/payments/gateway";
import { isCodAvailable } from "@/modules/payments/notifier";
import { PRICING, type PaymentMethod } from "@/modules/pricing/constants";
import { redeemCoupon, releaseCouponRedemption } from "@/modules/pricing/coupons.service";
import { CANCELLABLE, ORDER_POLICY } from "./constants";
import { startCodVerification } from "./cod.service";
import { createInvoiceForOrder } from "./invoice.service";
import { notifyOrder } from "@/modules/notifications/events";
import { refundOrder } from "./refund.service";

const orderRef = (orderNumber: string) => ({
  referenceType: "order",
  referenceId: orderNumber,
});

export type PlaceOrderInput = {
  addressId: string;
  paymentMethod: PaymentMethod;
  idempotencyKey: string;
};

/** What the browser needs to open Razorpay checkout. Null for COD. */
export type PaymentIntent = {
  keyId: string;
  providerOrderId: string;
  amount: number;
  currency: "INR";
};

/**
 * Turn the customer's bag into an order. Stock is already held by the checkout hold; this
 * pins prices and address as a snapshot, counts the coupon, and opens the payment.
 * The idempotency key makes a double-click or network retry return the first order.
 */
export async function placeOrder(userId: string, input: PlaceOrderInput) {
  await connectToDatabase();
  const uid = toObjectId(userId);

  const prior = await OrderModel.findOne({
    userId: uid,
    idempotencyKey: input.idempotencyKey,
  }).lean();
  if (prior) return { order: prior, intent: await intentFor(prior) };

  if (input.paymentMethod === "ONLINE") requirePaymentGateway();
  if (input.paymentMethod === "COD" && !isCodAvailable()) {
    throw new AppError("CONFLICT", "Cash on delivery is not available right now");
  }

  // One open order per bag: a second would share the first one's stock hold.
  const open = await OrderModel.findOne(
    { userId: uid, status: { $in: ["PENDING_PAYMENT", "PENDING_VERIFICATION"] } },
    { orderNumber: 1 },
  ).lean();
  if (open) {
    throw new AppError(
      "CONFLICT",
      "You already have an order waiting for payment. Finish or cancel it first",
      {
        orderNumber: open.orderNumber,
      },
    );
  }

  const address = await AddressModel.findOne({
    _id: toObjectId(input.addressId),
    userId: uid,
  }).lean();
  if (!address) throw new AppError("NOT_FOUND", "Choose a delivery address");

  const cart = await getOrCreateCart({ userId });
  const view = await buildCartView(cart, {
    paymentMethod: input.paymentMethod,
    ownerUserId: userId,
  });
  const issues = [...view.issues];
  if (view.pricedLines.length === 0) issues.push("Your bag is empty");
  if (input.paymentMethod === "COD" && view.total > PRICING.codMaxOrderValue) {
    issues.push("Cash on delivery is not available for orders this large");
  }
  if (issues.length > 0) throw new AppError("CONFLICT", issues[0]!, issues);

  // Hold (or keep holding) the stock for exactly this bag.
  const hold = await reserveForCheckout(userId, input.paymentMethod);
  const cartRef = { referenceType: "checkout", referenceId: hold.cartId };

  const orderNumber = `WW${100000 + (await nextSequence("order"))}`;
  const variants = await ProductVariantModel.find({
    _id: { $in: view.pricedLines.map((l) => toObjectId(l.variantId)) },
  }).lean();
  const vById = new Map(variants.map((v) => [String(v._id), v]));
  const lineById = new Map(view.lines.map((l) => [l.variantId, l]));

  const items = view.pricedLines.map((p) => {
    const l = lineById.get(p.variantId)!;
    const v = vById.get(p.variantId)!;
    return {
      variantId: v._id,
      productId: v.productId,
      name: l.name,
      sku: l.sku,
      size: l.size,
      color: l.color,
      imagePublicId: l.imagePublicId,
      quantity: p.quantity,
      unitPrice: p.unitPrice,
      mrp: l.mrp,
      discount: p.discount,
      net: p.net,
      taxRateBps: p.taxRateBps,
      taxIncluded: p.taxIncluded,
      ...(l.customisation ? { customisation: l.customisation } : {}),
    };
  });

  // Count the coupon first (idempotent per order). If anything below fails it is handed back.
  const couponCode = view.couponCode;
  if (couponCode) {
    await redeemCoupon({
      code: couponCode,
      userId,
      orderRef: orderNumber,
      discount: view.couponDiscount,
    });
  }

  const now = new Date();
  const cod = input.paymentMethod === "COD";
  let order: Order;
  try {
    const doc = await OrderModel.create({
      orderNumber,
      userId: uid,
      status: cod ? "PENDING_VERIFICATION" : "PENDING_PAYMENT",
      paymentMethod: input.paymentMethod,
      paymentStatus: cod ? "COD_DUE" : "PENDING",
      items,
      shippingAddress: {
        name: address.name,
        phone: address.phone,
        line1: address.line1,
        line2: address.line2,
        landmark: address.landmark,
        city: address.city,
        state: address.state,
        pincode: address.pincode,
      },
      pricing: {
        mrpTotal: view.mrpTotal,
        subtotal: view.subtotal,
        couponDiscount: view.couponDiscount,
        shipping: view.shipping,
        codFee: view.codFee,
        total: view.total,
        taxIncluded: view.taxIncluded,
      },
      couponCode,
      idempotencyKey: input.idempotencyKey,
      cartId: cart._id,
      timeline: [{ status: cod ? "PENDING_VERIFICATION" : "PENDING_PAYMENT", at: now }],
      expiresAt: new Date(now.getTime() + ORDER_POLICY.paymentWindowMinutes * 60_000),
    });
    order = doc.toObject();
  } catch (e) {
    if (couponCode) await releaseCouponRedemption(couponCode, orderNumber);
    if ((e as { code?: number }).code === 11000) {
      const won = await OrderModel.findOne({
        userId: uid,
        idempotencyKey: input.idempotencyKey,
      }).lean();
      if (won) return { order: won, intent: await intentFor(won) };
    }
    throw e;
  }

  // From here the stock belongs to the order, with time to pay.
  await reassignReservations(
    cartRef,
    orderRef(orderNumber),
    ORDER_POLICY.paymentWindowMinutes,
    now,
  );

  try {
    if (cod) {
      await PaymentModel.create({
        orderId: order._id,
        provider: "COD",
        amount: order.pricing!.total!,
      });
      await startCodVerification(order);
      return { order, intent: null };
    }
    const gateway = requirePaymentGateway();
    const { providerOrderId } = await gateway.createOrder({
      amount: order.pricing!.total!,
      receipt: orderNumber,
    });
    await PaymentModel.create({
      orderId: order._id,
      provider: "RAZORPAY",
      providerOrderId,
      amount: order.pricing!.total!,
    });
    return {
      order,
      intent: {
        keyId: gateway.publicKeyId,
        providerOrderId,
        amount: order.pricing!.total!,
        currency: "INR" as const,
      },
    };
  } catch (e) {
    // Could not open the payment: undo the order so the customer can simply try again.
    await cancelOrder({
      orderId: String(order._id),
      reason: "Could not start payment",
      system: true,
    });
    throw e;
  }
}

async function intentFor(order: Order): Promise<PaymentIntent | null> {
  if (order.paymentMethod !== "ONLINE" || order.status !== "PENDING_PAYMENT") return null;
  const payment = await PaymentModel.findOne({
    orderId: order._id,
    provider: "RAZORPAY",
  }).lean();
  const gateway = getPaymentGateway();
  if (!payment?.providerOrderId || !gateway) return null;
  return {
    keyId: gateway.publicKeyId,
    providerOrderId: payment.providerOrderId,
    amount: payment.amount,
    currency: "INR",
  };
}

/**
 * Payment is in (or the COD code was right): the order becomes real. Safe to call any
 * number of times, from the browser callback, the webhook, or both at once: only the call
 * that flips the status does the first step, and every later step is idempotent.
 */
export async function confirmOrder(orderId: string, opts: { actorId?: string } = {}) {
  await connectToDatabase();
  const id = toObjectId(orderId);
  const before = await OrderModel.findById(id).lean();
  if (!before) throw new AppError("NOT_FOUND", "Order not found");
  const ref = orderRef(before.orderNumber);

  if (before.status === "PENDING_PAYMENT" || before.status === "PENDING_VERIFICATION") {
    // Hold the stock for a day first: if a later step fails, the sweeper cannot free sold stock.
    await extendReservations(ref, 24 * 60);
    await OrderModel.findOneAndUpdate(
      { _id: id, status: { $in: ["PENDING_PAYMENT", "PENDING_VERIFICATION"] } },
      {
        $set: {
          status: "CONFIRMED",
          paymentStatus: before.paymentMethod === "ONLINE" ? "PAID" : "COD_DUE",
          confirmedAt: new Date(),
        },
        $unset: { expiresAt: 1 },
        $push: {
          timeline: {
            status: "CONFIRMED",
            at: new Date(),
            by: opts.actorId ? toObjectId(opts.actorId) : undefined,
          },
        },
      },
    );
  }
  void notifyOrder(orderId, "CONFIRMED");
  return completeConfirmation(orderId);
}

/** The idempotent follow-through after confirmation. Also used to repair half-finished orders. */
export async function completeConfirmation(orderId: string) {
  const order = await OrderModel.findById(toObjectId(orderId)).lean();
  if (!order) throw new AppError("NOT_FOUND", "Order not found");
  if (
    order.status === "PENDING_PAYMENT" ||
    order.status === "PENDING_VERIFICATION" ||
    order.status === "CANCELLED"
  ) {
    return order;
  }
  await commitReservations(orderRef(order.orderNumber));
  for (const item of order.items) {
    if (item.customisation) {
      await ProductionOrderModel.updateMany(
        {
          referenceType: "order",
          referenceId: order.orderNumber,
          variantId: item.variantId,
        },
        { $set: { customisation: item.customisation } },
      );
    }
  }
  await createInvoiceForOrder(order);
  if (order.cartId) {
    // Empty the bag the customer just paid for.
    await CartModel.updateOne(
      { _id: order.cartId, userId: order.userId },
      { $set: { lines: [] }, $unset: { couponCode: 1 } },
    );
  }
  return order;
}

export type CancelInput = {
  orderId: string;
  reason: string;
  /** Customer cancelling their own order. */
  customerId?: string;
  staffId?: string;
  /** Set by the system (expiry, failed payment start): no staff or customer involved. */
  system?: boolean;
};

/**
 * Cancel before the parcel leaves. The status flip is one conditional update, so a cancel
 * racing a "mark shipped" has exactly one winner. Afterwards stock returns to the shelf,
 * the coupon is handed back, and any money collected is refunded.
 */
export async function cancelOrder(input: CancelInput) {
  await connectToDatabase();
  const id = toObjectId(input.orderId);
  const filter: Record<string, unknown> = { _id: id, status: { $in: CANCELLABLE } };
  if (input.customerId) filter.userId = toObjectId(input.customerId);

  const before = await OrderModel.findOneAndUpdate(
    filter,
    {
      $set: { status: "CANCELLED", cancelledAt: new Date(), cancelReason: input.reason },
      $unset: { expiresAt: 1 },
      $push: {
        timeline: {
          status: "CANCELLED",
          at: new Date(),
          note: input.reason,
          by: input.staffId ? toObjectId(input.staffId) : undefined,
        },
      },
    },
    { returnDocument: "before" },
  ).lean();

  if (!before) {
    const exists = await OrderModel.findOne(
      input.customerId ? { _id: id, userId: toObjectId(input.customerId) } : { _id: id },
    ).lean();
    if (!exists) throw new AppError("NOT_FOUND", "Order not found");
    if (exists.status === "CANCELLED") return exists; // already done: cancelling twice is harmless
    throw new AppError(
      "CONFLICT",
      "This order has already shipped and can no longer be cancelled",
    );
  }

  const ref = orderRef(before.orderNumber);
  const wasConfirmed = before.status === "CONFIRMED" || before.status === "PROCESSING";
  await releaseReservations(ref, "Order cancelled");
  if (wasConfirmed) await restockCommitted(ref, input.staffId);
  if (before.couponCode)
    await releaseCouponRedemption(before.couponCode, before.orderNumber);
  if (wasConfirmed || !input.system) void notifyOrder(input.orderId, "CANCELLED");

  // Money back if the customer already paid online.
  if (before.paymentMethod === "ONLINE" && wasConfirmed) {
    await refundOrder({
      orderId: input.orderId,
      amount: (before.pricing?.total ?? 0) - before.amountRefunded,
      reason: `Order cancelled: ${input.reason}`,
      idempotencyKey: `cancel:${before.orderNumber}`,
      actorId: input.staffId,
    }).catch(() => undefined); // a failed refund stays visible as FAILED for staff to retry
  }
  return (await OrderModel.findById(id).lean())!;
}

/** Cancel unpaid orders whose payment window ended. Run on a schedule (Milestone 8) or via the admin API. */
export async function expirePendingOrders(now = new Date(), limit = 200) {
  await connectToDatabase();
  const stale = await OrderModel.find(
    {
      status: { $in: ["PENDING_PAYMENT", "PENDING_VERIFICATION"] },
      expiresAt: { $lte: now },
    },
    { _id: 1 },
  )
    .limit(limit)
    .lean();
  let n = 0;
  for (const o of stale) {
    try {
      await cancelOrder({
        orderId: String(o._id),
        reason: "Payment window expired",
        system: true,
      });
      n++;
    } catch {
      /* it moved on in the meantime: fine */
    }
  }
  return n;
}

/** Re-run the confirmation tail for confirmed orders that still hold uncommitted stock. */
export async function repairConfirmedOrders(limit = 100) {
  await connectToDatabase();
  const { InventoryReservationModel } = await import("@/models");
  const live = await InventoryReservationModel.find(
    { referenceType: "order", status: "ACTIVE" },
    { referenceId: 1 },
  )
    .limit(limit * 3)
    .lean();
  const numbers = [...new Set(live.map((r) => r.referenceId))];
  const orders = await OrderModel.find(
    {
      orderNumber: { $in: numbers },
      status: { $in: ["CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"] },
    },
    { _id: 1 },
  )
    .limit(limit)
    .lean();
  for (const o of orders) await completeConfirmation(String(o._id));
  return orders.length;
}

/** Re-open payment for an unpaid online order that belongs to this customer. */
export async function getPaymentIntent(
  userId: string,
  orderNumber: string,
): Promise<PaymentIntent | null> {
  await connectToDatabase();
  const order = await OrderModel.findOne({
    orderNumber,
    userId: toObjectId(userId),
  }).lean();
  if (!order) throw new AppError("NOT_FOUND", "Order not found");
  return intentFor(order);
}
