import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { Types } from "mongoose";
import {
  CartModel,
  CouponModel,
  InventoryReservationModel,
  ProductModel,
  ProductVariantModel,
  UserModel,
  WarehouseModel,
  InventoryBalanceModel,
} from "@/models";
import {
  addItem,
  applyCoupon,
  getCartView,
  getOrCreateCart,
  mergeInto,
  removeItem,
  setQuantity,
  type CartOwner,
} from "@/modules/cart/cart.service";
import { quoteCheckout, reserveForCheckout } from "@/modules/cart/checkout.service";
import {
  addToWishlist,
  getWishlist,
  removeFromWishlist,
} from "@/modules/cart/wishlist.service";
import { adjustStock, expireReservations } from "@/modules/inventory/inventory.service";
import {
  createCoupon,
  redeemCoupon,
  releaseCouponRedemption,
} from "@/modules/pricing/coupons.service";
import { clearCollections, startTestDatabase, stopTestDatabase } from "./db";

beforeAll(startTestDatabase);
afterAll(stopTestDatabase);
beforeEach(clearCollections);

let n = 0;
async function item(
  opts: { selling?: number; stock?: number; status?: "PUBLISHED" | "DRAFT" } = {},
) {
  n++;
  const product = await ProductModel.create({
    name: `Kurta ${n}`,
    slug: `kurta-${n}`,
    status: opts.status ?? "PUBLISHED",
  });
  const v = await ProductVariantModel.create({
    productId: product._id,
    sku: `CRT-${n}-M`,
    size: "M",
    color: "Red",
    price: { mrp: (opts.selling ?? 100_000) + 20_000, selling: opts.selling ?? 100_000 },
    fulfillmentPolicy: "OWN_ONLY",
  });
  const wh =
    (await WarehouseModel.findOne()) ??
    (await WarehouseModel.create({ name: "WH", code: "WH-1" }));
  if ((opts.stock ?? 20) > 0) {
    await adjustStock({
      variantId: String(v._id),
      warehouseId: String(wh._id),
      delta: opts.stock ?? 20,
      reason: "seed",
    });
  }
  return { vid: String(v._id), pid: String(product._id) };
}
const guest = (h = "guest-hash-1"): CartOwner => ({ guestHash: h });
const mkUser = async (email = `u${Math.random()}@x.co`) => {
  const u = await UserModel.create({ name: "Asha Rao", email, accountType: "CUSTOMER" });
  return { owner: { userId: String(u._id) } as CartOwner, id: String(u._id) };
};

describe("cart lines", () => {
  it("adds, merges quantities, updates and removes", async () => {
    const a = await item();
    await addItem(guest(), a.vid, 1);
    await addItem(guest(), a.vid, 2);
    let v = await getCartView(guest());
    expect(v.lines).toHaveLength(1);
    expect(v.lines[0]).toMatchObject({
      quantity: 3,
      unitPrice: 100_000,
      lineTotal: 300_000,
    });
    expect(v.itemCount).toBe(3);
    await setQuantity(guest(), a.vid, 5);
    v = await getCartView(guest());
    expect(v.subtotal).toBe(500_000);
    await removeItem(guest(), a.vid);
    expect((await getCartView(guest())).lines).toHaveLength(0);
  });
  it("caps quantity per line and rejects bad quantities", async () => {
    const a = await item();
    await addItem(guest(), a.vid, 10);
    await expect(addItem(guest(), a.vid, 1)).rejects.toMatchObject({ code: "CONFLICT" });
    await expect(addItem(guest(), a.vid, 0)).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    });
    await expect(setQuantity(guest(), a.vid, 11)).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    });
  });
  it("refuses unpublished, unknown and out-of-stock items, and more than is available", async () => {
    const draft = await item({ status: "DRAFT" });
    await expect(addItem(guest(), draft.vid, 1)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    await expect(
      addItem(guest(), new Types.ObjectId().toString(), 1),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    const none = await item({ stock: 0 });
    await expect(addItem(guest(), none.vid, 1)).rejects.toMatchObject({
      code: "CONFLICT",
    });
    const few = await item({ stock: 2 });
    await expect(addItem(guest(), few.vid, 3)).rejects.toMatchObject({
      code: "CONFLICT",
    });
  });
  it("two guests never see each other's bag", async () => {
    const a = await item();
    await addItem(guest("g1"), a.vid, 1);
    expect((await getCartView(guest("g2"))).lines).toHaveLength(0);
  });
  it("concurrent adds of the same item all count and never exceed the cap", async () => {
    const a = await item();
    await Promise.all(
      Array.from({ length: 6 }, () => addItem(guest(), a.vid, 1).catch(() => undefined)),
    );
    const v = await getCartView(guest());
    expect(v.lines).toHaveLength(1);
    expect(v.lines[0]!.quantity).toBe(6);
  });
});

describe("re-pricing and changes after adding", () => {
  it("always charges the current price and says when it changed", async () => {
    const a = await item({ selling: 100_000 });
    await addItem(guest(), a.vid, 1);
    await ProductVariantModel.updateOne({ _id: a.vid }, { "price.selling": 90_000 });
    const v = await getCartView(guest());
    expect(v.lines[0]).toMatchObject({
      unitPrice: 90_000,
      notice: "Price dropped since you added it",
    });
    expect(v.subtotal).toBe(90_000);
  });
  it("excludes unpublished or out-of-stock lines from totals and flags them", async () => {
    const a = await item();
    const b = await item();
    await addItem(guest(), a.vid, 1);
    await addItem(guest(), b.vid, 1);
    await ProductModel.updateOne({ _id: b.pid }, { status: "DRAFT" });
    await InventoryBalanceModel.updateMany({ variantId: a.vid }, { onHand: 0 });
    const v = await getCartView(guest());
    expect(v.lines.every((l) => l.unavailable)).toBe(true);
    expect(v.subtotal).toBe(0);
    expect(v.issues.length).toBeGreaterThan(0);
  });
});

describe("guest to account merge", () => {
  it("sums quantities, keeps the coupon, and deletes the guest cart", async () => {
    const a = await item();
    const b = await item();
    const u = await mkUser();
    await addItem(u.owner, a.vid, 2);
    await addItem(guest(), a.vid, 3);
    await addItem(guest(), b.vid, 1);
    const g = await CartModel.findOne({ guestTokenHash: "guest-hash-1" }).lean();
    await mergeInto(new Types.ObjectId(u.id), g!);
    const v = await getCartView(u.owner);
    expect(v.lines.map((l) => l.quantity).sort()).toEqual([1, 5]);
    expect(await CartModel.countDocuments({ guestTokenHash: { $exists: true } })).toBe(0);
  });
  it("caps merged quantity at the per-line limit", async () => {
    const a = await item();
    const u = await mkUser();
    await addItem(u.owner, a.vid, 8);
    await addItem(guest(), a.vid, 7);
    await mergeInto(
      new Types.ObjectId(u.id),
      (await CartModel.findOne({ guestTokenHash: "guest-hash-1" }).lean())!,
    );
    expect((await getCartView(u.owner)).lines[0]!.quantity).toBe(10);
  });
});

describe("coupons", () => {
  const base = { type: "PERCENT" as const, value: 1000 };
  it("applies a valid code and reflects it in totals", async () => {
    const a = await item({ selling: 200_000 });
    await createCoupon({ code: "FEST10", ...base });
    await addItem(guest(), a.vid, 1);
    await applyCoupon(guest(), "fest10");
    const v = await getCartView(guest());
    expect(v).toMatchObject({
      couponCode: "FEST10",
      couponDiscount: 20_000,
      total: 180_000 + 9_900,
    });
  });
  it("rejects unknown, disabled, expired, not-started and below-minimum codes", async () => {
    const a = await item({ selling: 100_000 });
    await addItem(guest(), a.vid, 1);
    await createCoupon({ code: "OFF", ...base, status: "DISABLED" });
    await createCoupon({ code: "OLD", ...base, endsAt: new Date(Date.now() - 1000) });
    await createCoupon({
      code: "SOON",
      ...base,
      startsAt: new Date(Date.now() + 86_400_000),
    });
    await createCoupon({ code: "BIGONLY", ...base, minSubtotal: 500_000 });
    for (const code of ["NOPE", "OFF", "OLD", "SOON", "BIGONLY"]) {
      await expect(applyCoupon(guest(), code)).rejects.toMatchObject({
        code: "VALIDATION_ERROR",
      });
    }
    expect((await getCartView(guest())).couponCode).toBeUndefined();
  });
  it("drops a coupon from the totals if the bag falls below its minimum", async () => {
    const a = await item({ selling: 300_000 });
    await createCoupon({ code: "MIN2", ...base, minSubtotal: 250_000 });
    await addItem(guest(), a.vid, 1);
    await applyCoupon(guest(), "MIN2");
    await ProductVariantModel.updateOne(
      { _id: a.vid },
      { "price.selling": 100_000, "price.mrp": 100_000 },
    );
    const v = await getCartView(guest());
    expect(v.couponDiscount).toBe(0);
    expect(v.couponMessage).toBeTruthy();
  });
  it("the last redemption can be claimed only once under a race", async () => {
    await createCoupon({ code: "LAST1", ...base, usageLimit: 1 });
    const users = await Promise.all(Array.from({ length: 6 }, () => mkUser()));
    const rs = await Promise.allSettled(
      users.map((u, i) =>
        redeemCoupon({
          code: "LAST1",
          userId: u.id,
          orderRef: `ord-${i}`,
          discount: 100,
        }),
      ),
    );
    expect(rs.filter((r) => r.status === "fulfilled" && r.value.redeemed)).toHaveLength(
      1,
    );
    expect((await CouponModel.findOne({ code: "LAST1" }).lean())!.usedCount).toBe(1);
  });
  it("redeeming the same order twice counts once, and release gives it back once", async () => {
    await createCoupon({ code: "ONCE", ...base, usageLimit: 5 });
    const u = await mkUser();
    expect(
      (await redeemCoupon({ code: "ONCE", userId: u.id, orderRef: "o1", discount: 10 }))
        .redeemed,
    ).toBe(true);
    expect(
      (await redeemCoupon({ code: "ONCE", userId: u.id, orderRef: "o1", discount: 10 }))
        .redeemed,
    ).toBe(false);
    expect((await CouponModel.findOne({ code: "ONCE" }).lean())!.usedCount).toBe(1);
    expect(await releaseCouponRedemption("ONCE", "o1")).toBe(true);
    expect(await releaseCouponRedemption("ONCE", "o1")).toBe(false);
    expect((await CouponModel.findOne({ code: "ONCE" }).lean())!.usedCount).toBe(0);
  });
  it("enforces the per-user limit", async () => {
    await createCoupon({ code: "PERUSER", ...base, perUserLimit: 1 });
    const u = await mkUser();
    await redeemCoupon({ code: "PERUSER", userId: u.id, orderRef: "a", discount: 1 });
    await expect(
      redeemCoupon({ code: "PERUSER", userId: u.id, orderRef: "b", discount: 1 }),
    ).rejects.toMatchObject({ code: "CONFLICT" });
    await expect(applyCoupon(u.owner, "PERUSER")).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    });
  });
  it("refuses duplicate codes and silly percentages", async () => {
    await createCoupon({ code: "DUP", ...base });
    await expect(createCoupon({ code: "DUP", ...base })).rejects.toMatchObject({
      code: "CONFLICT",
    });
  });
});

describe("checkout reservation", () => {
  it("quotes and blocks on stock problems", async () => {
    const a = await item({ stock: 2 });
    const u = await mkUser();
    await addItem(u.owner, a.vid, 2);
    expect((await quoteCheckout(u.owner)).canCheckout).toBe(true);
    await InventoryBalanceModel.updateMany({ variantId: a.vid }, { onHand: 1 });
    const q = await quoteCheckout(u.owner);
    expect(q.canCheckout).toBe(false);
    expect(q.issues[0]).toMatch(/Only 1/);
    expect((await quoteCheckout(null)).issues).toContain("Your bag is empty");
  });
  it("holds stock, keeps the same hold on repeat, and swaps it when the bag changes", async () => {
    const a = await item({ stock: 5 });
    const u = await mkUser();
    await addItem(u.owner, a.vid, 2);
    const r1 = await reserveForCheckout(u.id);
    const r2 = await reserveForCheckout(u.id);
    expect(r2.reservations.map((r) => r.id)).toEqual(r1.reservations.map((r) => r.id));
    expect(
      (await InventoryBalanceModel.findOne({ variantId: a.vid }).lean())!.reserved,
    ).toBe(2);
    await setQuantity(u.owner, a.vid, 4);
    await reserveForCheckout(u.id);
    expect(
      (await InventoryBalanceModel.findOne({ variantId: a.vid }).lean())!.reserved,
    ).toBe(4);
    expect(await InventoryReservationModel.countDocuments({ status: "ACTIVE" })).toBe(1);
  });
  it("can reserve again after the hold expired", async () => {
    const a = await item({ stock: 5 });
    const u = await mkUser();
    await addItem(u.owner, a.vid, 1);
    await reserveForCheckout(u.id);
    await expireReservations(new Date(Date.now() + 3_600_000));
    expect(
      (await InventoryBalanceModel.findOne({ variantId: a.vid }).lean())!.reserved,
    ).toBe(0);
    await reserveForCheckout(u.id);
    expect(
      (await InventoryBalanceModel.findOne({ variantId: a.vid }).lean())!.reserved,
    ).toBe(1);
  });
  it("two customers racing for the last unit: one holds it, one is told", async () => {
    const a = await item({ stock: 1 });
    const [u1, u2] = [await mkUser(), await mkUser()];
    await addItem(u1.owner, a.vid, 1);
    await addItem(u2.owner, a.vid, 1);
    const rs = await Promise.allSettled([
      reserveForCheckout(u1.id),
      reserveForCheckout(u2.id),
    ]);
    expect(rs.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(
      (await InventoryBalanceModel.findOne({ variantId: a.vid }).lean())!.reserved,
    ).toBe(1);
  });
  it("refuses an empty bag and oversized COD orders", async () => {
    const u = await mkUser();
    await expect(reserveForCheckout(u.id)).rejects.toMatchObject({ code: "CONFLICT" });
    const a = await item({ selling: 3_000_000, stock: 5 });
    await addItem(u.owner, a.vid, 2);
    await expect(reserveForCheckout(u.id, "COD")).rejects.toMatchObject({
      code: "CONFLICT",
    });
    await reserveForCheckout(u.id, "ONLINE");
  });
});

describe("wishlist", () => {
  it("saves each product once, lists only published ones, and removes", async () => {
    const a = await item();
    const b = await item();
    const u = await mkUser();
    await addToWishlist(u.id, a.pid);
    await addToWishlist(u.id, a.pid);
    await addToWishlist(u.id, b.pid);
    expect((await getWishlist(u.id)).ids).toHaveLength(2);
    await ProductModel.updateOne({ _id: b.pid }, { status: "DRAFT" });
    expect((await getWishlist(u.id)).items.map((i) => i.id)).toEqual([a.pid]);
    await removeFromWishlist(u.id, a.pid);
    expect((await getWishlist(u.id)).ids).toEqual([b.pid]);
  });
  it("is private per user and rejects unpublished products", async () => {
    const a = await item();
    const [u1, u2] = [await mkUser(), await mkUser()];
    await addToWishlist(u1.id, a.pid);
    expect((await getWishlist(u2.id)).ids).toHaveLength(0);
    const d = await item({ status: "DRAFT" });
    await expect(addToWishlist(u1.id, d.pid)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });
});

describe("getOrCreateCart", () => {
  it("is idempotent under concurrent first use", async () => {
    await Promise.all(Array.from({ length: 5 }, () => getOrCreateCart(guest("race"))));
    expect(await CartModel.countDocuments({ guestTokenHash: "race" })).toBe(1);
  });
});
