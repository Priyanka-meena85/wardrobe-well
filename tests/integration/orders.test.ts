import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  AddressModel,
  CartModel,
  CodChallengeModel,
  CouponModel,
  InventoryBalanceModel,
  InventoryReservationModel,
  InvoiceModel,
  OrderModel,
  PaymentModel,
  ProductModel,
  ProductVariantModel,
  RefundModel,
  UserModel,
  WarehouseModel,
  WebhookEventModel,
} from "@/models";
import { addItem, getCartView } from "@/modules/cart/cart.service";
import { adjustStock } from "@/modules/inventory/inventory.service";
import { MockGateway, setPaymentGatewayForTests } from "@/modules/payments/gateway";
import { setNotifierForTests } from "@/modules/payments/notifier";
import {
  handleRazorpayWebhook,
  recordCapture,
  verifyBrowserPayment,
} from "@/modules/payments/payment.service";
import { checkoutSignature, webhookSignature } from "@/modules/payments/signatures";
import { createCoupon } from "@/modules/pricing/coupons.service";
import { checkCodCode, resendCodCode } from "@/modules/orders/cod.service";
import {
  addTrackingEvent,
  createShipment,
  startProcessing,
} from "@/modules/orders/fulfilment.service";
import {
  cancelOrder,
  confirmOrder,
  expirePendingOrders,
  placeOrder,
} from "@/modules/orders/order.service";
import { refundOrder, retryRefund } from "@/modules/orders/refund.service";
import {
  approveReturn,
  receiveReturn,
  rejectReturn,
  requestReturn,
} from "@/modules/orders/returns.service";
import { clearCollections, startTestDatabase, stopTestDatabase } from "./db";

beforeAll(startTestDatabase);
afterAll(stopTestDatabase);

let gw: MockGateway;
let codes: { phone: string; code: string }[];
beforeEach(async () => {
  await clearCollections();
  gw = new MockGateway();
  codes = [];
  setPaymentGatewayForTests(gw);
  setNotifierForTests({
    sendOtp: async (phone, code) => void codes.push({ phone, code }),
  });
});

let n = 0;
async function customer(state = "Rajasthan") {
  n++;
  const u = await UserModel.create({
    name: "Asha Rao",
    email: `c${n}@x.co`,
    accountType: "CUSTOMER",
  });
  const a = await AddressModel.create({
    userId: u._id,
    name: "Asha Rao",
    phone: "+919876543210",
    line1: "12 MG Road",
    city: "Jaipur",
    state,
    pincode: "302001",
  });
  return { id: String(u._id), addressId: String(a._id) };
}
async function stocked(opts: { selling?: number; stock?: number } = {}) {
  n++;
  const selling = opts.selling ?? 100_000;
  const p = await ProductModel.create({
    name: `Saree ${n}`,
    slug: `saree-${n}`,
    status: "PUBLISHED",
  });
  const v = await ProductVariantModel.create({
    productId: p._id,
    sku: `ORD-${n}-M`,
    size: "M",
    color: "Red",
    price: { mrp: selling + 20_000, selling, taxRateBps: 500 },
    fulfillmentPolicy: "OWN_ONLY",
  });
  const wh =
    (await WarehouseModel.findOne()) ??
    (await WarehouseModel.create({ name: "WH", code: "WH-1" }));
  await adjustStock({
    variantId: String(v._id),
    warehouseId: String(wh._id),
    delta: opts.stock ?? 10,
    reason: "seed",
  });
  return String(v._id);
}
const balance = async (vid: string) =>
  (await InventoryBalanceModel.findOne({ variantId: vid }).lean())!;
let k = 0;
const key = () => `idem-${++k}`;

async function onlineOrder(
  opts: { selling?: number; qty?: number; stock?: number; state?: string } = {},
) {
  const c = await customer(opts.state);
  const vid = await stocked(opts);
  await addItem({ userId: c.id }, vid, opts.qty ?? 1);
  const { order, intent } = await placeOrder(c.id, {
    addressId: c.addressId,
    paymentMethod: "ONLINE",
    idempotencyKey: key(),
  });
  return { c, vid, order, intent: intent! };
}
const pay = (
  c: { id: string },
  order: { orderNumber: string },
  intent: { providerOrderId: string },
  paymentId = `pay_${++k}`,
) =>
  verifyBrowserPayment(c.id, {
    orderNumber: order.orderNumber,
    providerOrderId: intent.providerOrderId,
    providerPaymentId: paymentId,
    signature: checkoutSignature(intent.providerOrderId, paymentId, gw.signingSecret),
  });
const fresh = (id: unknown) =>
  OrderModel.findById(id)
    .lean()
    .then((o) => o!);
const WH_SECRET = "mock-webhook-secret";
const hook = (event: object, id = `evt_${++k}`, secret = WH_SECRET) => {
  const raw = JSON.stringify(event);
  return handleRazorpayWebhook(raw, webhookSignature(raw, secret), id);
};
const captured = (
  intent: { providerOrderId: string; amount: number },
  paymentId: string,
  amount = intent.amount,
) => ({
  event: "payment.captured",
  payload: {
    payment: { entity: { id: paymentId, order_id: intent.providerOrderId, amount } },
  },
});

describe("placing an online order", () => {
  it("snapshots prices and address, holds stock under the order, and opens a payment", async () => {
    const { order, intent, vid } = await onlineOrder({ selling: 150_000, qty: 2 });
    expect(order).toMatchObject({
      status: "PENDING_PAYMENT",
      paymentStatus: "PENDING",
      paymentMethod: "ONLINE",
    });
    expect(order.orderNumber).toMatch(/^WW1\d{5}$/);
    expect(order.pricing).toMatchObject({
      subtotal: 300_000,
      shipping: 0,
      total: 300_000,
    });
    expect(order.items[0]).toMatchObject({
      quantity: 2,
      unitPrice: 150_000,
      net: 300_000,
    });
    expect(order.shippingAddress.pincode).toBe("302001");
    expect(intent).toMatchObject({ amount: 300_000, currency: "INR" });
    expect(gw.orders[0]).toMatchObject({ amount: 300_000, receipt: order.orderNumber });
    expect(await balance(vid)).toMatchObject({ onHand: 10, reserved: 2 });
    expect(
      await InventoryReservationModel.countDocuments({
        referenceType: "order",
        referenceId: order.orderNumber,
        status: "ACTIVE",
      }),
    ).toBe(1);
  });

  it("later catalogue price changes never alter a placed order", async () => {
    const { order, vid } = await onlineOrder({ selling: 100_000 });
    await ProductVariantModel.updateOne({ _id: vid }, { "price.selling": 50_000 });
    expect((await fresh(order._id)).items[0]!.unitPrice).toBe(100_000);
  });

  it("is idempotent for the same key and blocks a second open order", async () => {
    const c = await customer();
    const vid = await stocked();
    await addItem({ userId: c.id }, vid, 1);
    const input = {
      addressId: c.addressId,
      paymentMethod: "ONLINE" as const,
      idempotencyKey: "same-key",
    };
    const a = await placeOrder(c.id, input);
    const b = await placeOrder(c.id, input);
    expect(String(b.order._id)).toBe(String(a.order._id));
    expect(await OrderModel.countDocuments()).toBe(1);
    await expect(
      placeOrder(c.id, { ...input, idempotencyKey: "other-key" }),
    ).rejects.toMatchObject({
      code: "CONFLICT",
    });
  });

  it("double-click race creates one order", async () => {
    const c = await customer();
    const vid = await stocked();
    await addItem({ userId: c.id }, vid, 1);
    const input = {
      addressId: c.addressId,
      paymentMethod: "ONLINE" as const,
      idempotencyKey: "race",
    };
    await Promise.allSettled([
      placeOrder(c.id, input),
      placeOrder(c.id, input),
      placeOrder(c.id, input),
    ]);
    expect(await OrderModel.countDocuments()).toBe(1);
    expect((await balance(vid)).reserved).toBe(1);
  });

  it("rejects empty bag, someone else's address, and a missing gateway", async () => {
    const c = await customer();
    await expect(
      placeOrder(c.id, {
        addressId: c.addressId,
        paymentMethod: "ONLINE",
        idempotencyKey: key(),
      }),
    ).rejects.toMatchObject({ code: "CONFLICT" });
    const vid = await stocked();
    await addItem({ userId: c.id }, vid, 1);
    const other = await customer();
    await expect(
      placeOrder(c.id, {
        addressId: other.addressId,
        paymentMethod: "ONLINE",
        idempotencyKey: key(),
      }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    setPaymentGatewayForTests(null);
    await expect(
      placeOrder(c.id, {
        addressId: c.addressId,
        paymentMethod: "ONLINE",
        idempotencyKey: key(),
      }),
    ).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("counts a coupon once and still totals correctly", async () => {
    await createCoupon({ code: "SAVE10", type: "PERCENT", value: 1000 });
    const c = await customer();
    const vid = await stocked({ selling: 200_000 });
    await addItem({ userId: c.id }, vid, 1);
    await CartModel.updateOne({ userId: c.id }, { couponCode: "SAVE10" });
    const { order } = await placeOrder(c.id, {
      addressId: c.addressId,
      paymentMethod: "ONLINE",
      idempotencyKey: key(),
    });
    expect(order.pricing!.couponDiscount).toBe(20_000);
    expect(order.pricing!.total).toBe(180_000 + 9_900); // below the free-shipping line after the discount
    expect((await CouponModel.findOne({ code: "SAVE10" }).lean())!.usedCount).toBe(1);
  });
});

describe("paying", () => {
  it("confirms, commits stock, issues an invoice and empties the bag; paying twice changes nothing", async () => {
    const { c, order, intent, vid } = await onlineOrder({ qty: 2 });
    expect((await pay(c, order, intent, "pay_A")).outcome).toBe("CONFIRMED");
    await pay(c, order, intent, "pay_A");
    const o = await fresh(order._id);
    expect(o).toMatchObject({ status: "CONFIRMED", paymentStatus: "PAID" });
    expect(await balance(vid)).toMatchObject({ onHand: 8, reserved: 0 });
    expect(await InvoiceModel.countDocuments({ orderId: o._id })).toBe(1);
    expect((await getCartView({ userId: c.id })).lines).toHaveLength(0);
    expect(await PaymentModel.findOne({ orderId: o._id }).lean()).toMatchObject({
      status: "CAPTURED",
      providerPaymentId: "pay_A",
    });
  });

  it("rejects a forged signature, a wrong provider order, and another customer's order", async () => {
    const { c, order, intent } = await onlineOrder();
    const bad = {
      orderNumber: order.orderNumber,
      providerOrderId: intent.providerOrderId,
      providerPaymentId: "pay_X",
    };
    await expect(
      verifyBrowserPayment(c.id, { ...bad, signature: "0".repeat(64) }),
    ).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    });
    await expect(
      verifyBrowserPayment(c.id, {
        ...bad,
        providerOrderId: "order_other",
        signature: checkoutSignature("order_other", "pay_X", gw.signingSecret),
      }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    const intruder = await customer();
    await expect(
      verifyBrowserPayment(intruder.id, {
        ...bad,
        signature: checkoutSignature(intent.providerOrderId, "pay_X", gw.signingSecret),
      }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect((await fresh(order._id)).status).toBe("PENDING_PAYMENT");
  });

  it("browser callback and webhook arriving together confirm exactly once", async () => {
    const { c, order, intent, vid } = await onlineOrder({ qty: 3 });
    await Promise.all([
      pay(c, order, intent, "pay_RACE"),
      hook(captured(intent, "pay_RACE")),
      hook(captured(intent, "pay_RACE"), "evt_other"),
    ]);
    expect(await balance(vid)).toMatchObject({ onHand: 7, reserved: 0 });
    expect(await InvoiceModel.countDocuments()).toBe(1);
    expect(
      (await fresh(order._id)).timeline.filter((t) => t.status === "CONFIRMED"),
    ).toHaveLength(1);
  });
});

describe("webhooks", () => {
  it("confirms on payment.captured and ignores a replay of the same event", async () => {
    const { order, intent, vid } = await onlineOrder();
    expect((await hook(captured(intent, "pay_W"), "evt_1")).outcome).toBe("CONFIRMED");
    expect(await hook(captured(intent, "pay_W"), "evt_1")).toEqual({
      duplicate: true,
      outcome: "ignored",
    });
    expect((await fresh(order._id)).status).toBe("CONFIRMED");
    expect((await balance(vid)).onHand).toBe(9);
  });

  it("rejects bad or missing signatures and missing event ids", async () => {
    const { intent } = await onlineOrder();
    const raw = JSON.stringify(captured(intent, "pay_Z"));
    await expect(
      handleRazorpayWebhook(raw, webhookSignature(raw, "wrong-secret"), "e1"),
    ).rejects.toMatchObject({
      code: "UNAUTHENTICATED",
    });
    await expect(handleRazorpayWebhook(raw, null, "e1")).rejects.toMatchObject({
      code: "UNAUTHENTICATED",
    });
    await expect(
      handleRazorpayWebhook(raw, webhookSignature(raw, WH_SECRET), null),
    ).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    });
    await expect(
      handleRazorpayWebhook(
        raw.replace("pay_Z", "pay_Y"),
        webhookSignature(raw, WH_SECRET),
        "e2",
      ),
    ).rejects.toMatchObject({ code: "UNAUTHENTICATED" });
  });

  it("never confirms an order when the captured amount is wrong", async () => {
    const { order, intent } = await onlineOrder({ selling: 100_000 });
    expect((await hook(captured(intent, "pay_S", 1_000))).outcome).toBe(
      "AMOUNT_MISMATCH",
    );
    const o = await fresh(order._id);
    expect(o.status).toBe("PENDING_PAYMENT");
    expect(o.timeline.some((t) => t.status === "PAYMENT_MISMATCH")).toBe(true);
  });

  it("records a payment failure without cancelling, and a later success still works", async () => {
    const { order, intent } = await onlineOrder();
    await hook({
      event: "payment.failed",
      payload: {
        payment: {
          entity: {
            order_id: intent.providerOrderId,
            error_description: "Card declined",
          },
        },
      },
    });
    expect(await PaymentModel.findOne({ orderId: order._id }).lean()).toMatchObject({
      status: "FAILED",
      failureReason: "Card declined",
    });
    expect((await hook(captured(intent, "pay_OK"))).outcome).toBe("CONFIRMED");
  });

  it("retries an event whose first attempt crashed before finishing", async () => {
    const { order, intent } = await onlineOrder();
    await WebhookEventModel.create({
      provider: "RAZORPAY",
      eventId: "evt_crash",
      type: "payment.captured",
    });
    expect((await hook(captured(intent, "pay_C"), "evt_crash")).outcome).toBe(
      "CONFIRMED",
    );
    expect((await fresh(order._id)).status).toBe("CONFIRMED");
  });

  it("unknown provider orders are acknowledged, not errors", async () => {
    expect(
      (await hook(captured({ providerOrderId: "order_nope", amount: 1 }, "pay_N")))
        .outcome,
    ).toBe("UNKNOWN_ORDER");
  });
});

describe("payment windows and late payments", () => {
  it("expires unpaid orders, frees the stock and hands the coupon back", async () => {
    await createCoupon({ code: "EXP10", type: "PERCENT", value: 1000 });
    const c = await customer();
    const vid = await stocked();
    await addItem({ userId: c.id }, vid, 2);
    await CartModel.updateOne({ userId: c.id }, { couponCode: "EXP10" });
    const { order } = await placeOrder(c.id, {
      addressId: c.addressId,
      paymentMethod: "ONLINE",
      idempotencyKey: key(),
    });
    expect(await expirePendingOrders(new Date(Date.now() + 3_600_000))).toBe(1);
    expect((await fresh(order._id)).status).toBe("CANCELLED");
    expect((await balance(vid)).reserved).toBe(0);
    expect((await CouponModel.findOne({ code: "EXP10" }).lean())!.usedCount).toBe(0);
    expect(await expirePendingOrders(new Date(Date.now() + 3_600_000))).toBe(0);
  });

  it("refunds automatically when money arrives after the order was cancelled", async () => {
    const { c, order, intent } = await onlineOrder({ selling: 100_000 });
    await cancelOrder({
      orderId: String(order._id),
      reason: "changed mind",
      customerId: c.id,
    });
    expect((await hook(captured(intent, "pay_LATE"))).outcome).toBe("REFUNDED_LATE");
    expect(gw.refunds).toHaveLength(1);
    expect(gw.refunds[0]).toMatchObject({
      providerPaymentId: "pay_LATE",
      amount: order.pricing!.total,
    });
    await hook(captured(intent, "pay_LATE"), "evt_replay2");
    expect(gw.refunds).toHaveLength(1);
    expect(await fresh(order._id)).toMatchObject({
      status: "CANCELLED",
      amountRefunded: order.pricing!.total,
      paymentStatus: "REFUNDED",
    });
  });
});

describe("cancelling", () => {
  it("returns stock and refunds the full amount for a paid order, and is safe to repeat", async () => {
    const { c, order, intent, vid } = await onlineOrder({ qty: 2 });
    await pay(c, order, intent, "pay_P");
    expect((await balance(vid)).onHand).toBe(8);
    await cancelOrder({
      orderId: String(order._id),
      reason: "Ordered by mistake",
      customerId: c.id,
    });
    await cancelOrder({ orderId: String(order._id), reason: "again", customerId: c.id });
    expect(await balance(vid)).toMatchObject({ onHand: 10, reserved: 0 });
    expect(gw.refunds).toHaveLength(1);
    expect(await fresh(order._id)).toMatchObject({
      status: "CANCELLED",
      paymentStatus: "REFUNDED",
      amountRefunded: order.pricing!.total,
    });
  });

  it("cannot cancel after shipping, or someone else's order", async () => {
    const { c, order, intent } = await onlineOrder();
    await pay(c, order, intent);
    await expect(
      cancelOrder({
        orderId: String(order._id),
        reason: "x",
        customerId: (await customer()).id,
      }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    await startProcessing(String(order._id), c.id);
    await createShipment(String(order._id), { carrier: "Delhivery", awb: "AWB1" }, c.id);
    await expect(
      cancelOrder({ orderId: String(order._id), reason: "x", customerId: c.id }),
    ).rejects.toMatchObject({
      code: "CONFLICT",
    });
  });

  it("a cancel racing the 'shipped' step has exactly one winner", async () => {
    const { c, order, intent, vid } = await onlineOrder();
    await pay(c, order, intent);
    await startProcessing(String(order._id), c.id);
    const [a, b] = await Promise.allSettled([
      cancelOrder({ orderId: String(order._id), reason: "race", customerId: c.id }),
      createShipment(String(order._id), { carrier: "X", awb: "AWB-RACE" }, c.id),
    ]);
    const o = await fresh(order._id);
    if (a.status === "fulfilled") {
      expect(o.status).toBe("CANCELLED");
      expect(b.status).toBe("rejected");
      expect((await balance(vid)).onHand).toBe(10);
    } else {
      expect(o.status).toBe("SHIPPED");
      expect((await balance(vid)).onHand).toBe(9);
    }
  });
});

describe("refunds", () => {
  it("supports partial refunds and never exceeds what was paid", async () => {
    const { c, order, intent } = await onlineOrder({ selling: 100_000, qty: 3 });
    await pay(c, order, intent);
    const id = String(order._id);
    await refundOrder({
      orderId: id,
      amount: 100_000,
      reason: "goodwill",
      idempotencyKey: "r1",
    });
    expect(await fresh(order._id)).toMatchObject({
      paymentStatus: "PARTIALLY_REFUNDED",
      amountRefunded: 100_000,
    });
    await expect(
      refundOrder({
        orderId: id,
        amount: 250_000,
        reason: "too much",
        idempotencyKey: "r2",
      }),
    ).rejects.toMatchObject({ code: "CONFLICT" });
    await refundOrder({
      orderId: id,
      amount: 200_000,
      reason: "rest",
      idempotencyKey: "r3",
    });
    expect(await fresh(order._id)).toMatchObject({
      paymentStatus: "REFUNDED",
      amountRefunded: 300_000,
    });
  });

  it("is idempotent per key", async () => {
    const { c, order, intent } = await onlineOrder();
    await pay(c, order, intent);
    const a = await refundOrder({
      orderId: String(order._id),
      amount: 10_000,
      reason: "x",
      idempotencyKey: "same",
    });
    const b = await refundOrder({
      orderId: String(order._id),
      amount: 10_000,
      reason: "x",
      idempotencyKey: "same",
    });
    expect(String(b._id)).toBe(String(a._id));
    expect(gw.refunds).toHaveLength(1);
    expect((await fresh(order._id)).amountRefunded).toBe(10_000);
  });

  it("concurrent refunds together cannot exceed the total", async () => {
    const { c, order, intent } = await onlineOrder({ selling: 100_000 });
    await pay(c, order, intent);
    const rs = await Promise.allSettled(
      Array.from({ length: 6 }, (_, i) =>
        refundOrder({
          orderId: String(order._id),
          amount: 40_000,
          reason: "x",
          idempotencyKey: `c${i}`,
        }),
      ),
    );
    expect(rs.filter((r) => r.status === "fulfilled")).toHaveLength(2);
    expect((await fresh(order._id)).amountRefunded).toBeLessThanOrEqual(
      order.pricing!.total!,
    );
  });

  it("a provider failure keeps the record, frees the amount, and can be retried", async () => {
    const { c, order, intent } = await onlineOrder();
    await pay(c, order, intent);
    gw.failRefunds = true;
    const failed = await refundOrder({
      orderId: String(order._id),
      amount: 50_000,
      reason: "x",
      idempotencyKey: "f1",
    });
    expect(failed.status).toBe("FAILED");
    expect((await fresh(order._id)).amountRefunded).toBe(0);
    gw.failRefunds = false;
    const ok = await retryRefund(String(failed._id));
    expect(ok.status).toBe("PROCESSED");
    expect((await fresh(order._id)).amountRefunded).toBe(50_000);
    expect(await RefundModel.countDocuments({ status: "PROCESSED" })).toBe(1);
  });

  it("refuses refunds when nothing was paid", async () => {
    const { order } = await onlineOrder();
    await expect(
      refundOrder({
        orderId: String(order._id),
        amount: 1_000,
        reason: "x",
        idempotencyKey: "np",
      }),
    ).rejects.toMatchObject({ code: "CONFLICT" });
    await expect(
      refundOrder({
        orderId: String(order._id),
        amount: 0,
        reason: "x",
        idempotencyKey: "z",
      }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });
});

describe("cash on delivery", () => {
  async function codOrder() {
    const c = await customer();
    const vid = await stocked({ selling: 100_000 });
    await addItem({ userId: c.id }, vid, 1);
    const { order, intent } = await placeOrder(c.id, {
      addressId: c.addressId,
      paymentMethod: "COD",
      idempotencyKey: key(),
    });
    return { c, vid, order, intent };
  }

  it("holds the order until the right code is entered, then confirms with the COD fee", async () => {
    const { c, order, intent, vid } = await codOrder();
    expect(intent).toBeNull();
    expect(order).toMatchObject({
      status: "PENDING_VERIFICATION",
      paymentStatus: "COD_DUE",
    });
    expect(order.pricing!.codFee).toBe(5_000);
    expect(order.pricing!.total).toBe(
      order.pricing!.subtotal! + order.pricing!.shipping! + 5_000,
    );
    expect(codes).toHaveLength(1);
    expect(codes[0]!.phone).toBe("+919876543210");
    expect(codes[0]!.code).toMatch(/^\d{6}$/);
    expect(await balance(vid)).toMatchObject({ reserved: 1 });
    const r = await checkCodCode(c.id, order.orderNumber, codes[0]!.code);
    await confirmOrder(r.orderId);
    expect(await fresh(order._id)).toMatchObject({
      status: "CONFIRMED",
      paymentStatus: "COD_DUE",
    });
    expect(await balance(vid)).toMatchObject({ onHand: 9, reserved: 0 });
  });

  it("locks after too many wrong guesses, even if the right code follows", async () => {
    const { c, order } = await codOrder();
    for (let i = 0; i < 5; i++) {
      await expect(checkCodCode(c.id, order.orderNumber, "000000")).rejects.toMatchObject(
        { code: "VALIDATION_ERROR" },
      );
    }
    await expect(
      checkCodCode(c.id, order.orderNumber, codes[0]!.code),
    ).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    });
  });

  it("rejects expired codes and other customers", async () => {
    const { c, order } = await codOrder();
    await expect(
      checkCodCode(
        c.id,
        order.orderNumber,
        codes[0]!.code,
        new Date(Date.now() + 11 * 60_000),
      ),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(
      checkCodCode((await customer()).id, order.orderNumber, codes[0]!.code),
    ).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });

  it("enforces the resend cooldown and cap", async () => {
    const { c, order } = await codOrder();
    await expect(resendCodCode(c.id, order.orderNumber)).rejects.toMatchObject({
      code: "RATE_LIMITED",
    });
    const ago = () =>
      CodChallengeModel.updateOne({}, { lastSentAt: new Date(Date.now() - 120_000) });
    await ago();
    await resendCodCode(c.id, order.orderNumber);
    expect(codes).toHaveLength(2);
    await ago();
    await resendCodCode(c.id, order.orderNumber);
    await ago();
    await expect(resendCodCode(c.id, order.orderNumber)).rejects.toMatchObject({
      code: "RATE_LIMITED",
    });
    await expect(
      checkCodCode(c.id, order.orderNumber, codes[0]!.code),
    ).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    });
  });

  it("is unavailable without a way to deliver the code, and above the order limit", async () => {
    setNotifierForTests(null);
    const c = await customer();
    const vid = await stocked();
    await addItem({ userId: c.id }, vid, 1);
    await expect(
      placeOrder(c.id, {
        addressId: c.addressId,
        paymentMethod: "COD",
        idempotencyKey: key(),
      }),
    ).rejects.toMatchObject({ code: "CONFLICT" });
    setNotifierForTests({ sendOtp: async () => undefined });
    const big = await stocked({ selling: 3_000_000 });
    await addItem({ userId: c.id }, big, 2);
    await expect(
      placeOrder(c.id, {
        addressId: c.addressId,
        paymentMethod: "COD",
        idempotencyKey: key(),
      }),
    ).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("cash is recorded as collected on delivery and refunds then need staff payout", async () => {
    const { c, order } = await codOrder();
    await confirmOrder(
      (await checkCodCode(c.id, order.orderNumber, codes[0]!.code)).orderId,
    );
    await expect(
      refundOrder({
        orderId: String(order._id),
        amount: 1_000,
        reason: "x",
        idempotencyKey: "cod1",
      }),
    ).rejects.toMatchObject({ code: "CONFLICT" });
    await startProcessing(String(order._id), c.id);
    const s = await createShipment(
      String(order._id),
      { carrier: "Delhivery", awb: "COD-1" },
      c.id,
    );
    await addTrackingEvent(String(s._id), { status: "DELIVERED" });
    expect(await fresh(order._id)).toMatchObject({
      status: "DELIVERED",
      paymentStatus: "COD_COLLECTED",
    });
    const refund = await refundOrder({
      orderId: String(order._id),
      amount: 1_000,
      reason: "goodwill",
      idempotencyKey: "cod2",
    });
    expect(refund.status).toBe("PENDING");
    expect(gw.refunds).toHaveLength(0);
  });
});

describe("fulfilment", () => {
  it("moves through processing, shipped and delivered in order only", async () => {
    const { c, order, intent } = await onlineOrder();
    await pay(c, order, intent);
    const id = String(order._id);
    await expect(
      createShipment(id, { carrier: "X", awb: "A1" }, c.id),
    ).rejects.toMatchObject({ code: "CONFLICT" });
    await startProcessing(id, c.id);
    await expect(startProcessing(id, c.id)).rejects.toMatchObject({ code: "CONFLICT" });
    const s = await createShipment(
      id,
      { carrier: "Delhivery", awb: "A1", trackingUrl: "https://t.example/A1" },
      c.id,
    );
    await addTrackingEvent(String(s._id), {
      status: "IN_TRANSIT",
      location: "Jaipur hub",
    });
    await addTrackingEvent(String(s._id), { status: "DELIVERED" });
    await expect(
      addTrackingEvent(String(s._id), { status: "IN_TRANSIT" }),
    ).rejects.toMatchObject({
      code: "CONFLICT",
    });
    const o = await fresh(order._id);
    expect(o.status).toBe("DELIVERED");
    expect(o.deliveredAt).toBeTruthy();
    expect(o.timeline.map((t) => t.status)).toEqual([
      "PENDING_PAYMENT",
      "CONFIRMED",
      "PROCESSING",
      "SHIPPED",
      "DELIVERED",
    ]);
  });

  it("rejects a duplicate AWB and does not leave the order half-shipped", async () => {
    const a = await onlineOrder();
    const b = await onlineOrder();
    for (const x of [a, b]) {
      await pay(x.c, x.order, x.intent);
      await startProcessing(String(x.order._id), x.c.id);
    }
    await createShipment(
      String(a.order._id),
      { carrier: "Delhivery", awb: "DUP" },
      a.c.id,
    );
    await expect(
      createShipment(String(b.order._id), { carrier: "Delhivery", awb: "DUP" }, b.c.id),
    ).rejects.toMatchObject({ code: "CONFLICT" });
    expect((await fresh(b.order._id)).status).toBe("PROCESSING");
  });
});

describe("returns", () => {
  async function delivered(qty = 3, selling = 100_000) {
    const x = await onlineOrder({ qty, selling, stock: 20 });
    await pay(x.c, x.order, x.intent);
    await startProcessing(String(x.order._id), x.c.id);
    const s = await createShipment(
      String(x.order._id),
      { carrier: "D", awb: `R${++k}` },
      x.c.id,
    );
    await addTrackingEvent(String(s._id), { status: "DELIVERED" });
    const o = await fresh(x.order._id);
    return { ...x, order: o, itemId: String(o.items[0]!._id) };
  }

  it("refunds the returned units' paid amount and can restock them", async () => {
    const { c, order, itemId, vid } = await delivered(3, 100_000);
    const r = await requestReturn(c.id, order.orderNumber, [
      { itemId, quantity: 2, reason: "WRONG_SIZE" },
    ]);
    await approveReturn(String(r._id));
    const done = await receiveReturn(String(r._id), { restock: true });
    expect(done).toMatchObject({ status: "REFUNDED", refundAmount: 200_000 });
    expect(gw.refunds[0]!.amount).toBe(200_000);
    const o = await fresh(order._id);
    expect(o.items[0]!.returnedQuantity).toBe(2);
    expect(o.paymentStatus).toBe("PARTIALLY_REFUNDED");
    expect((await balance(vid)).onHand).toBe(20 - 3 + 2);
  });

  it("cannot be received twice or refunded twice", async () => {
    const { c, order, itemId } = await delivered();
    const r = await requestReturn(c.id, order.orderNumber, [
      { itemId, quantity: 1, reason: "DEFECTIVE" },
    ]);
    await approveReturn(String(r._id));
    await Promise.allSettled([
      receiveReturn(String(r._id), { restock: false }),
      receiveReturn(String(r._id), { restock: false }),
    ]);
    expect(gw.refunds).toHaveLength(1);
    expect((await fresh(order._id)).amountRefunded).toBe(100_000);
  });

  it("enforces quantity limits, the window, delivery, ownership and rejection", async () => {
    const { c, order, itemId } = await delivered(2);
    await expect(
      requestReturn(c.id, order.orderNumber, [{ itemId, quantity: 3, reason: "OTHER" }]),
    ).rejects.toMatchObject({ code: "CONFLICT" });
    await requestReturn(c.id, order.orderNumber, [
      { itemId, quantity: 2, reason: "OTHER" },
    ]);
    await expect(
      requestReturn(c.id, order.orderNumber, [{ itemId, quantity: 1, reason: "OTHER" }]),
    ).rejects.toMatchObject({ code: "CONFLICT" });
    await expect(
      requestReturn((await customer()).id, order.orderNumber, [
        { itemId, quantity: 1, reason: "OTHER" },
      ]),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    const late = await delivered();
    await expect(
      requestReturn(
        late.c.id,
        late.order.orderNumber,
        [{ itemId: late.itemId, quantity: 1, reason: "OTHER" }],
        new Date(Date.now() + 8 * 86_400_000),
      ),
    ).rejects.toMatchObject({ code: "CONFLICT" });
    const undelivered = await onlineOrder();
    await pay(undelivered.c, undelivered.order, undelivered.intent);
    await expect(
      requestReturn(undelivered.c.id, undelivered.order.orderNumber, [
        { itemId: String(undelivered.order.items[0]!._id), quantity: 1, reason: "OTHER" },
      ]),
    ).rejects.toMatchObject({ code: "CONFLICT" });
    const again = await delivered();
    const r2 = await requestReturn(again.c.id, again.order.orderNumber, [
      { itemId: again.itemId, quantity: 1, reason: "CHANGED_MIND" },
    ]);
    await rejectReturn(String(r2._id), "Worn item");
    await expect(approveReturn(String(r2._id))).rejects.toMatchObject({
      code: "CONFLICT",
    });
    await expect(receiveReturn(String(r2._id), { restock: false })).rejects.toMatchObject(
      { code: "CONFLICT" },
    );
  });
});

describe("invoices", () => {
  it("splits GST into CGST+SGST in the seller's state and IGST outside it; lines add up to the order", async () => {
    const inState = await onlineOrder({ selling: 100_001, state: "Rajasthan" });
    const outState = await onlineOrder({ selling: 100_001, state: "Maharashtra" });
    for (const x of [inState, outState]) await pay(x.c, x.order, x.intent);
    const a = (await InvoiceModel.findOne({ orderId: inState.order._id }).lean())!;
    const b = (await InvoiceModel.findOne({ orderId: outState.order._id }).lean())!;
    expect(a.intraState).toBe(true);
    expect(a.lines[0]!.cgst! + a.lines[0]!.sgst!).toBe(
      a.lines[0]!.total! - a.lines[0]!.taxableValue!,
    );
    expect(a.lines[0]!.igst).toBe(0);
    expect(b.intraState).toBe(false);
    expect(b.lines[0]!.igst).toBe(b.lines[0]!.total! - b.lines[0]!.taxableValue!);
    expect(b.lines[0]!.cgst).toBe(0);
    for (const inv of [a, b]) {
      expect(
        inv.lines.reduce((s, l) => s + l.total!, 0) + inv.shipping! + inv.codFee!,
      ).toBe(inv.total);
    }
  });

  it("numbers invoices sequentially within a financial year", async () => {
    const x = await onlineOrder();
    const y = await onlineOrder();
    await pay(x.c, x.order, x.intent);
    await pay(y.c, y.order, y.intent);
    const nums = (await InvoiceModel.find().sort({ invoiceNumber: 1 }).lean()).map(
      (i) => i.invoiceNumber,
    );
    expect(nums[0]).toMatch(/^WW\/\d{4}\/000001$/);
    expect(nums[1]).toMatch(/^WW\/\d{4}\/000002$/);
  });

  it("recordCapture heals a confirmed order missing its follow-through", async () => {
    const x = await onlineOrder();
    await pay(x.c, x.order, x.intent, "pay_H");
    await InvoiceModel.deleteMany({});
    await recordCapture({
      providerOrderId: x.intent.providerOrderId,
      providerPaymentId: "pay_H",
    });
    expect(await InvoiceModel.countDocuments()).toBe(1);
  });
});
