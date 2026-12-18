import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { Types } from "mongoose";
import {
  BackInStockModel,
  CartModel,
  NewsletterSubscriberModel,
  NotificationModel,
  OrderModel,
  ProductModel,
  ProductVariantModel,
  UserModel,
  WarehouseModel,
} from "@/models";
import type { OrderStatus } from "@/modules/orders/constants";
import { rateLimit } from "@/lib/rate-limit";
import { adjustStock } from "@/modules/inventory/inventory.service";
import { notifyOrder } from "@/modules/notifications/events";
import { runScheduledJobs } from "@/modules/notifications/jobs";
import {
  backInStockSchema,
  notifyBackInStock,
  remindAbandonedCarts,
  requestBackInStock,
} from "@/modules/notifications/lifecycle.service";
import {
  createCampaign,
  sendCampaign,
  subscribe,
  unsubscribe,
} from "@/modules/notifications/marketing.service";
import {
  enqueueEmail,
  MAX_ATTEMPTS,
  processOutbox,
  retryFailed,
} from "@/modules/notifications/outbox.service";
import {
  setProviderForTests,
  type EmailMessage,
  type MessageProvider,
} from "@/modules/notifications/providers";
import { escapeHtml } from "@/modules/notifications/templates";
import { getOtpNotifier, setNotifierForTests } from "@/modules/payments/notifier";
import { clearCollections, startTestDatabase, stopTestDatabase } from "./db";

beforeAll(startTestDatabase);
afterAll(stopTestDatabase);

class FakeProvider implements MessageProvider {
  email = true;
  whatsapp = true;
  sent: EmailMessage[] = [];
  otps: { to: string; code: string }[] = [];
  failNext = 0;
  async sendEmail(m: EmailMessage) {
    if (this.failNext > 0) {
      this.failNext--;
      throw new Error("provider down");
    }
    await new Promise((r) => setTimeout(r, 5));
    this.sent.push(m);
    return { id: `id-${this.sent.length}` };
  }
  async sendWhatsAppOtp(to: string, code: string) {
    this.otps.push({ to, code });
    return { id: "wa-1" };
  }
}

let p: FakeProvider;
let n = 0;
beforeEach(async () => {
  await clearCollections();
  p = new FakeProvider();
  setProviderForTests(p);
  setNotifierForTests(undefined);
});

const queue = (key: string, extra: Partial<Parameters<typeof enqueueEmail>[0]> = {}) =>
  enqueueEmail({
    template: "ABANDONED_CART",
    to: "a@x.co",
    key,
    payload: { name: "Asha" },
    ...extra,
  });

describe("outbox", () => {
  it("queues once per key and sends it", async () => {
    expect(await queue("k1")).toBe(true);
    expect(await queue("k1")).toBe(false);
    expect(await NotificationModel.countDocuments()).toBe(1);
    expect(await processOutbox()).toMatchObject({ sent: 1, failed: 0 });
    expect(p.sent).toHaveLength(1);
    expect(p.sent[0]!.to).toBe("a@x.co");
    expect((await NotificationModel.findOne().lean())!.status).toBe("SENT");
    expect(await processOutbox()).toMatchObject({ sent: 0 });
  });

  it("records SKIPPED instead of building a backlog when no provider exists", async () => {
    setProviderForTests(null);
    await queue("k2");
    expect(await NotificationModel.findOne().lean()).toMatchObject({ status: "SKIPPED" });
    setProviderForTests(p);
    expect(await processOutbox()).toMatchObject({ sent: 0 });
    expect(p.sent).toHaveLength(0);
  });

  it("retries with backoff, then gives up and can be re-queued by hand", async () => {
    await queue("k3");
    p.failNext = 99;
    let now = new Date();
    for (let i = 1; i < MAX_ATTEMPTS; i++) {
      expect(await processOutbox(10, now)).toMatchObject({ retried: 1 });
      const m = (await NotificationModel.findOne().lean())!;
      expect(m.status).toBe("QUEUED");
      expect(m.nextAttemptAt.getTime()).toBeGreaterThan(now.getTime());
      // not due yet: nothing happens
      expect(await processOutbox(10, now)).toMatchObject({
        sent: 0,
        retried: 0,
        failed: 0,
      });
      now = new Date(m.nextAttemptAt.getTime() + 1000);
    }
    expect(await processOutbox(10, now)).toMatchObject({ failed: 1 });
    expect(await NotificationModel.findOne().lean()).toMatchObject({
      status: "FAILED",
      attempts: MAX_ATTEMPTS,
    });
    p.failNext = 0;
    expect(await retryFailed()).toBe(1);
    expect(await processOutbox()).toMatchObject({ sent: 1 });
  });

  it("two workers at once never send the same message twice", async () => {
    for (let i = 0; i < 12; i++) await queue(`par-${i}`, { to: `u${i}@x.co` });
    await Promise.all([processOutbox(), processOutbox(), processOutbox()]);
    expect(p.sent).toHaveLength(12);
    expect(new Set(p.sent.map((m) => m.to)).size).toBe(12);
  });

  it("puts messages stuck by a crashed worker back in line", async () => {
    await queue("stuck");
    await NotificationModel.collection.updateOne(
      {},
      { $set: { status: "PROCESSING", lockedAt: new Date(Date.now() - 3_600_000) } },
    );
    expect(await processOutbox()).toMatchObject({ recovered: 1, sent: 1 });
  });
});

describe("transactional emails", () => {
  async function order(status: OrderStatus = "CONFIRMED") {
    n++;
    const u = await UserModel.create({
      name: "Asha Rao",
      email: `asha${n}@x.co`,
      accountType: "CUSTOMER",
    });
    const v = new Types.ObjectId();
    const o = await OrderModel.create({
      orderNumber: `WW8${n}`,
      userId: u._id,
      status,
      paymentMethod: "ONLINE",
      paymentStatus: "PAID",
      idempotencyKey: `k${n}`,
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
          name: "Saree",
          sku: "S",
          size: "M",
          color: "Red",
          quantity: 1,
          unitPrice: 1000,
          mrp: 1000,
          discount: 0,
          net: 1000,
          taxRateBps: 500,
          taxIncluded: 0,
        },
      ],
      pricing: { total: 123_400 },
      timeline: [],
    });
    return { u, o };
  }
  it("sends an order email once per event, with the order total and a link", async () => {
    const { u, o } = await order();
    await notifyOrder(String(o._id), "CONFIRMED");
    await notifyOrder(String(o._id), "CONFIRMED");
    await notifyOrder(String(o._id), "SHIPPED", { carrier: "Delhivery", awb: "AWB9" });
    expect(await NotificationModel.countDocuments()).toBe(2);
    await processOutbox();
    const conf = p.sent.find((m) => m.subject.includes("confirmed"))!;
    expect(conf.to).toBe(u.email);
    expect(conf.html).toContain("1,234");
    expect(conf.html).toContain(`/account/orders/${o.orderNumber}`);
    expect(p.sent.find((m) => m.subject.includes("on its way"))!.text).toContain("AWB9");
  });
  it("never throws into the order flow when something is missing", async () => {
    await expect(
      notifyOrder(new Types.ObjectId().toString(), "CONFIRMED"),
    ).resolves.toBeUndefined();
    await expect(notifyOrder("not-an-id", "CONFIRMED")).resolves.toBeUndefined();
  });
  it("escapes customer-controlled text in HTML", () => {
    expect(escapeHtml(`<script>alert("x")</script>`)).not.toContain("<script>");
  });
});

describe("newsletter and campaigns", () => {
  it("subscribe is idempotent, unsubscribe works, resubscribe is a fresh choice", async () => {
    await subscribe("a@x.co");
    await subscribe("a@x.co");
    expect(await NewsletterSubscriberModel.countDocuments()).toBe(1);
    const s = (await NewsletterSubscriberModel.findOne().lean())!;
    expect(s.unsubscribeToken).toMatch(/^[a-f0-9]{48}$/);
    await unsubscribe(s.unsubscribeToken);
    expect((await NewsletterSubscriberModel.findOne().lean())!.status).toBe(
      "UNSUBSCRIBED",
    );
    await expect(unsubscribe("f".repeat(48))).resolves.toMatchObject({
      ok: true,
      changed: false,
    });
    await subscribe("a@x.co");
    expect((await NewsletterSubscriberModel.findOne().lean())!.status).toBe("SUBSCRIBED");
  });

  it("a campaign reaches only subscribers, once, with an unsubscribe link, and escapes its body", async () => {
    for (const e of ["a@x.co", "b@x.co", "c@x.co"]) await subscribe(e);
    await unsubscribe(
      (await NewsletterSubscriberModel.findOne({ email: "c@x.co" }).lean())!
        .unsubscribeToken,
    );
    await UserModel.create({
      name: "Not subscribed",
      email: "d@x.co",
      accountType: "CUSTOMER",
    });
    const c = await createCampaign(
      {
        name: "Festive",
        subject: "Festive edit",
        body: "Hello <b>there</b>\n\nSecond paragraph",
      },
      new Types.ObjectId().toString(),
    );
    const r = await sendCampaign(c.id);
    expect(r.queued).toBe(2);
    await expect(sendCampaign(c.id)).rejects.toMatchObject({ code: "CONFLICT" });
    await processOutbox();
    expect(p.sent.map((m) => m.to).sort()).toEqual(["a@x.co", "b@x.co"]);
    const m = p.sent[0]!;
    expect(m.unsubscribeUrl).toMatch(/\/unsubscribe\?token=[a-f0-9]{48}$/);
    expect(m.html).toContain("Unsubscribe");
    expect(m.html).not.toContain("<b>there</b>");
    expect(m.html).toContain("&lt;b&gt;");
  });

  it("someone who unsubscribes after the campaign was queued is not emailed", async () => {
    await subscribe("a@x.co");
    await subscribe("b@x.co");
    const c = await createCampaign(
      { name: "X", subject: "Subject here", body: "Body text long enough" },
      new Types.ObjectId().toString(),
    );
    await sendCampaign(c.id);
    await unsubscribe(
      (await NewsletterSubscriberModel.findOne({ email: "b@x.co" }).lean())!
        .unsubscribeToken,
    );
    await processOutbox();
    expect(p.sent.map((m) => m.to)).toEqual(["a@x.co"]);
    expect(await NotificationModel.findOne({ to: "b@x.co" }).lean()).toMatchObject({
      status: "SKIPPED",
    });
  });

  it("concurrent sends of one campaign queue it once", async () => {
    for (let i = 0; i < 5; i++) await subscribe(`u${i}@x.co`);
    const c = await createCampaign(
      { name: "X", subject: "Subject here", body: "Body text long enough" },
      new Types.ObjectId().toString(),
    );
    const rs = await Promise.allSettled([
      sendCampaign(c.id),
      sendCampaign(c.id),
      sendCampaign(c.id),
    ]);
    expect(rs.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(await NotificationModel.countDocuments()).toBe(5);
  });
});

describe("back in stock", () => {
  async function variant(stock = 0) {
    n++;
    const pr = await ProductModel.create({
      name: `Saree ${n}`,
      slug: `bis-${n}`,
      status: "PUBLISHED",
    });
    const v = await ProductVariantModel.create({
      productId: pr._id,
      sku: `BIS-${n}`,
      size: "M",
      color: "Red",
      price: { mrp: 2000, selling: 1000, taxRateBps: 500 },
      fulfillmentPolicy: "OWN_ONLY",
    });
    const wh =
      (await WarehouseModel.findOne()) ??
      (await WarehouseModel.create({ name: "WH", code: "WH-1" }));
    if (stock)
      await adjustStock({
        variantId: String(v._id),
        warehouseId: String(wh._id),
        delta: stock,
        reason: "seed",
      });
    return { v, wh };
  }
  it("only for out-of-stock items; emails once when it returns", async () => {
    const { v, wh } = await variant(5);
    await expect(
      requestBackInStock({ variantId: String(v._id), email: "a@x.co" }),
    ).rejects.toMatchObject({ code: "CONFLICT" });
    const o = await variant(0);
    const id = String(o.v._id);
    await requestBackInStock({ variantId: id, email: "a@x.co" });
    await requestBackInStock({ variantId: id, email: "a@x.co" });
    expect(await BackInStockModel.countDocuments()).toBe(1);
    expect(await notifyBackInStock()).toBe(0); // still out of stock
    await adjustStock({
      variantId: id,
      warehouseId: String(wh._id),
      delta: 3,
      reason: "restock",
    });
    expect(await notifyBackInStock()).toBe(1);
    expect(await notifyBackInStock()).toBe(0); // told once
    await processOutbox();
    expect(p.sent[0]!.subject).toContain("back in stock");
  });
  it("rejects bad input", () => {
    expect(backInStockSchema.safeParse({ variantId: "x", email: "a@x.co" }).success).toBe(
      false,
    );
    expect(
      backInStockSchema.safeParse({ variantId: "a".repeat(24), email: "nope" }).success,
    ).toBe(false);
  });
});

describe("abandoned carts", () => {
  async function cart(opts: { idleHours: number; userActive?: boolean }) {
    n++;
    const u = await UserModel.create({
      name: "Asha Rao",
      email: `cart${n}@x.co`,
      accountType: "CUSTOMER",
      status: opts.userActive === false ? "BLOCKED" : "ACTIVE",
    });
    const c = await CartModel.create({
      userId: u._id,
      lines: [{ variantId: new Types.ObjectId(), quantity: 1, priceAtAdd: 100 }],
    });
    await CartModel.collection.updateOne(
      { _id: c._id },
      { $set: { updatedAt: new Date(Date.now() - opts.idleHours * 3_600_000) } },
    );
    return { u, c };
  }
  it("reminds an idle bag once, not a fresh or ancient one, not a blocked user", async () => {
    await cart({ idleHours: 5 });
    await cart({ idleHours: 0.1 });
    await cart({ idleHours: 200 });
    await cart({ idleHours: 5, userActive: false });
    expect(await remindAbandonedCarts()).toBe(1);
    expect(await remindAbandonedCarts()).toBe(0);
    await processOutbox();
    expect(p.sent).toHaveLength(1);
    expect(p.sent[0]!.html).toContain("/cart");
  });
  it("two sweeps at once send one reminder", async () => {
    await cart({ idleHours: 5 });
    await Promise.all([remindAbandonedCarts(), remindAbandonedCarts()]);
    expect(await NotificationModel.countDocuments()).toBe(1);
  });
  it("does not nag someone who already ordered after leaving", async () => {
    const { u } = await cart({ idleHours: 5 });
    const v = new Types.ObjectId();
    await OrderModel.create({
      orderNumber: "WW8999",
      userId: u._id,
      status: "CONFIRMED",
      paymentMethod: "ONLINE",
      paymentStatus: "PAID",
      idempotencyKey: "z",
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
          name: "S",
          sku: "S",
          size: "M",
          color: "R",
          quantity: 1,
          unitPrice: 1,
          mrp: 1,
          discount: 0,
          net: 1,
          taxRateBps: 0,
          taxIncluded: 0,
        },
      ],
      pricing: { total: 1 },
      timeline: [],
    });
    expect(await remindAbandonedCarts()).toBe(0);
  });
});

describe("rate limiting", () => {
  it("allows up to the limit per window and keys are independent", async () => {
    const t = Date.now();
    await rateLimit("k:a", 2, 60, t);
    await rateLimit("k:a", 2, 60, t);
    await expect(rateLimit("k:a", 2, 60, t)).rejects.toMatchObject({
      code: "RATE_LIMITED",
    });
    await expect(rateLimit("k:b", 2, 60, t)).resolves.toBeUndefined();
    await expect(rateLimit("k:a", 2, 60, t + 61_000)).resolves.toBeUndefined(); // next window
  });
  it("concurrent calls cannot slip past the limit", async () => {
    const t = Date.now();
    const rs = await Promise.allSettled(
      Array.from({ length: 12 }, () => rateLimit("k:race", 5, 60, t)),
    );
    expect(rs.filter((r) => r.status === "fulfilled")).toHaveLength(5);
  });
});

describe("COD codes over WhatsApp and the scheduler", () => {
  it("COD is available only when a WhatsApp-capable provider exists", async () => {
    expect(getOtpNotifier()).not.toBeNull();
    await getOtpNotifier()!.sendOtp("+919876543210", "123456");
    expect(p.otps).toEqual([{ to: "+919876543210", code: "123456" }]);
    p.whatsapp = false;
    expect(getOtpNotifier()).toBeNull();
    setProviderForTests(null);
    expect(getOtpNotifier()).toBeNull();
  });
  it("runScheduledJobs runs every job and one failure does not stop the rest", async () => {
    await queue("sched");
    p.failNext = 1;
    const r = await runScheduledJobs();
    expect(Object.keys(r).sort()).toEqual([
      "abandonedCarts",
      "backInStock",
      "expiredOrders",
      "expiredReservations",
      "outbox",
      "repairedOrders",
    ]);
    expect(r.outbox).toMatchObject({ retried: 1 });
  });
});
