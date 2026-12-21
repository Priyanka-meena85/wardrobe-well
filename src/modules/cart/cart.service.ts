import "server-only";
import mongoose, { type Types } from "mongoose";
import { AppError } from "@/lib/api/errors";
import { connectToDatabase } from "@/lib/db/mongoose";
import {
  CartModel,
  InventoryReservationModel,
  ProductModel,
  ProductVariantModel,
  type Cart,
} from "@/models";
import { toObjectId } from "@/modules/catalogue/catalogue.service";
import { getAvailabilityDetail } from "@/modules/inventory/inventory.service";
import { lookupCoupon } from "@/modules/pricing/coupons.service";
import { PRICING, type PaymentMethod } from "@/modules/pricing/constants";
import {
  computePricing,
  evaluateCoupon,
  type CouponRule,
} from "@/modules/pricing/pricing";

export const GUEST_CART_COOKIE = "ww_cart";
export const GUEST_CART_DAYS = 30;

export type CartOwner =
  { userId: string; guestHash?: undefined } | { userId?: undefined; guestHash: string };

const ownerFilter = (o: CartOwner) =>
  o.userId ? { userId: toObjectId(o.userId) } : { guestTokenHash: o.guestHash };
const guestExpiry = () => new Date(Date.now() + GUEST_CART_DAYS * 86_400_000);

export async function getOrCreateCart(owner: CartOwner) {
  await connectToDatabase();
  const filter = ownerFilter(owner);
  const setOnInsert = owner.userId ? {} : { expiresAt: guestExpiry() };
  try {
    await CartModel.updateOne(
      filter,
      { $setOnInsert: { ...filter, lines: [], ...setOnInsert } },
      { upsert: true },
    );
  } catch (e) {
    if ((e as { code?: number }).code !== 11000) throw e; // lost a creation race: the cart exists
  }
  const cart = await CartModel.findOne(filter).lean();
  if (!cart) throw new AppError("INTERNAL_ERROR", "Could not open your bag");
  return cart;
}

/** Fold a guest cart into the user's cart (sums quantities, capped), then delete the guest cart. */
export async function mergeInto(userId: Types.ObjectId, guest: Cart) {
  await mongoose.connection.transaction(async (session) => {
    const mine = await CartModel.findOne({ userId }, null, { session }).lean();
    const lines = new Map(
      (mine?.lines ?? []).map((l) => [String(l.variantId), { ...l }]),
    );
    for (const g of guest.lines) {
      const cur = lines.get(String(g.variantId));
      if (cur)
        cur.quantity = Math.min(PRICING.maxQuantityPerLine, cur.quantity + g.quantity);
      else if (lines.size < PRICING.maxLines) lines.set(String(g.variantId), { ...g });
    }
    await CartModel.updateOne(
      { userId },
      {
        $set: {
          lines: [...lines.values()],
          couponCode: mine?.couponCode ?? guest.couponCode,
        },
        $setOnInsert: { userId },
      },
      { upsert: true, session },
    );
    await CartModel.deleteOne({ _id: guest._id }, { session });
  });
}

async function sellableVariant(variantId: string) {
  const variant = await ProductVariantModel.findOne({
    _id: toObjectId(variantId),
    status: "ACTIVE",
  }).lean();
  const product = variant
    ? await ProductModel.findOne(
        { _id: variant.productId, status: "PUBLISHED" },
        { _id: 1 },
      ).lean()
    : null;
  if (!variant || !product)
    throw new AppError("NOT_FOUND", "This item is no longer available");
  return variant;
}

/**
 * Units this customer is already holding in checkout. They are not "taken" from the
 * customer who holds them, so they must not count against their own edits.
 */
async function ownHolds(
  cartId: Types.ObjectId | undefined,
): Promise<Map<string, number>> {
  if (!cartId) return new Map();
  const rows = await InventoryReservationModel.find(
    { referenceType: "checkout", referenceId: String(cartId), status: "ACTIVE" },
    { variantId: 1, quantity: 1 },
  ).lean();
  const m = new Map<string, number>();
  for (const r of rows)
    m.set(String(r.variantId), (m.get(String(r.variantId)) ?? 0) + r.quantity);
  return m;
}

/** Most the customer may have of this variant, counting their own hold. 0 means unavailable. */
function effectiveMax(
  a: { purchasable: boolean; maxQuantity: number } | undefined,
  hold: number,
) {
  const base = a?.purchasable ? a.maxQuantity : 0;
  return Math.min(PRICING.maxQuantityPerLine, base + hold);
}

async function assertQuantityAvailable(
  variantId: string,
  quantity: number,
  cartId?: Types.ObjectId,
) {
  const [[a], holds] = await Promise.all([
    getAvailabilityDetail([variantId]),
    ownHolds(cartId),
  ]);
  const max = effectiveMax(a, holds.get(variantId) ?? 0);
  if (max === 0) throw new AppError("CONFLICT", "This item is out of stock");
  if (quantity > max)
    throw new AppError("CONFLICT", `Only ${max} available in this size`);
}

export async function addItem(
  owner: CartOwner,
  variantId: string,
  quantity: number,
  customisation?: Record<string, string | undefined>,
) {
  if (
    !Number.isInteger(quantity) ||
    quantity < 1 ||
    quantity > PRICING.maxQuantityPerLine
  ) {
    throw new AppError(
      "VALIDATION_ERROR",
      `Quantity must be 1 to ${PRICING.maxQuantityPerLine}`,
    );
  }
  const variant = await sellableVariant(variantId);
  const cart = await getOrCreateCart(owner);
  const existing = cart.lines.find((l) => String(l.variantId) === variantId);
  const target = (existing?.quantity ?? 0) + quantity;
  if (target > PRICING.maxQuantityPerLine) {
    throw new AppError(
      "CONFLICT",
      `You can buy up to ${PRICING.maxQuantityPerLine} of one item`,
    );
  }
  await assertQuantityAvailable(variantId, target, cart._id);
  const cleanCustom =
    customisation && Object.values(customisation).some((v) => v && v.trim())
      ? Object.fromEntries(Object.entries(customisation).filter(([, v]) => v && v.trim()))
      : undefined;

  if (existing) {
    const r = await CartModel.updateOne(
      {
        _id: cart._id,
        lines: {
          $elemMatch: {
            variantId: variant._id,
            quantity: { $lte: PRICING.maxQuantityPerLine - quantity },
          },
        },
      },
      {
        $inc: { "lines.$.quantity": quantity },
        ...(cleanCustom ? { $set: { "lines.$.customisation": cleanCustom } } : {}),
      },
    );
    if (r.modifiedCount !== 1)
      throw new AppError(
        "CONFLICT",
        `You can buy up to ${PRICING.maxQuantityPerLine} of one item`,
      );
  } else {
    if (cart.lines.length >= PRICING.maxLines)
      throw new AppError("CONFLICT", "Your bag is full");
    const r = await CartModel.updateOne(
      { _id: cart._id, "lines.variantId": { $ne: variant._id } },
      {
        $push: {
          lines: {
            variantId: variant._id,
            quantity,
            priceAtAdd: variant.price.selling,
            addedAt: new Date(),
            ...(cleanCustom ? { customisation: cleanCustom } : {}),
          },
        },
      },
    );
    if (r.modifiedCount !== 1) return addItem(owner, variantId, quantity, customisation); // added concurrently: retry as an increment
  }
}

export async function setQuantity(owner: CartOwner, variantId: string, quantity: number) {
  if (
    !Number.isInteger(quantity) ||
    quantity < 1 ||
    quantity > PRICING.maxQuantityPerLine
  ) {
    throw new AppError(
      "VALIDATION_ERROR",
      `Quantity must be 1 to ${PRICING.maxQuantityPerLine}`,
    );
  }
  const cart = await getOrCreateCart(owner);
  await assertQuantityAvailable(variantId, quantity, cart._id);
  const r = await CartModel.updateOne(
    { ...ownerFilter(owner), "lines.variantId": toObjectId(variantId) },
    { $set: { "lines.$.quantity": quantity } },
  );
  if (r.matchedCount !== 1)
    throw new AppError("NOT_FOUND", "That item is not in your bag");
}

export async function removeItem(owner: CartOwner, variantId: string) {
  await connectToDatabase();
  await CartModel.updateOne(ownerFilter(owner), {
    $pull: { lines: { variantId: toObjectId(variantId) } },
  });
}

export async function clearCart(owner: CartOwner) {
  await connectToDatabase();
  await CartModel.updateOne(ownerFilter(owner), {
    $set: { lines: [] },
    $unset: { couponCode: 1 },
  });
}

export async function applyCoupon(owner: CartOwner, code: string) {
  const cart = await getOrCreateCart(owner);
  const { rule } = await lookupCoupon(code, owner.userId);
  const view = await buildCartView(cart, { ownerUserId: owner.userId });
  const r = evaluateCoupon(rule, view.subtotal);
  if (!r.ok) throw new AppError("VALIDATION_ERROR", r.reason);
  await CartModel.updateOne({ _id: cart._id }, { $set: { couponCode: rule.code } });
}

export async function removeCoupon(owner: CartOwner) {
  await connectToDatabase();
  await CartModel.updateOne(ownerFilter(owner), { $unset: { couponCode: 1 } });
}

/* ------------------------------------------------------------------ */

export type { CartLineView, CartView } from "./types";
import type { CartLineView, CartView } from "./types";

type CartLike = {
  _id?: Types.ObjectId;
  lines: {
    variantId: Types.ObjectId;
    quantity: number;
    priceAtAdd: number;
    customisation?: Record<string, string | undefined>;
  }[];
  couponCode?: string | null;
};

export async function buildCartView(
  cart: CartLike,
  opts: { paymentMethod?: PaymentMethod; ownerUserId?: string } = {},
): Promise<CartView> {
  if (cart.lines.length === 0 && !cart.couponCode) {
    const pricing = computePricing({
      lines: [],
      coupon: null,
      paymentMethod: opts.paymentMethod,
    });
    return {
      pricedLines: [],
      lines: [],
      itemCount: 0,
      subtotal: pricing.subtotal,
      mrpTotal: pricing.mrpTotal,
      savings: pricing.productSavings + pricing.couponDiscount,
      couponCode: undefined,
      couponDiscount: pricing.couponDiscount,
      couponMessage: undefined,
      shipping: pricing.shipping,
      codFee: pricing.codFee,
      total: pricing.total,
      taxIncluded: pricing.taxIncluded,
      freeShippingRemaining: pricing.freeShippingRemaining,
      issues: [],
    };
  }
  await connectToDatabase();
  const ids = cart.lines.map((l) => l.variantId);
  const [variants, avail, holds] = await Promise.all([
    ProductVariantModel.find({ _id: { $in: ids }, status: "ACTIVE" }).lean(),
    getAvailabilityDetail(ids.map(String)),
    ownHolds(cart._id),
  ]);
  const products = await ProductModel.find(
    { _id: { $in: variants.map((v) => v.productId) }, status: "PUBLISHED" },
    { name: 1, slug: 1, primaryImagePublicId: 1 },
  ).lean();
  const vById = new Map(variants.map((v) => [String(v._id), v]));
  const pById = new Map(products.map((p) => [String(p._id), p]));
  const aById = new Map(avail.map((a) => [a.variantId, a]));

  const issues: string[] = [];
  const lines: CartLineView[] = cart.lines.map((l) => {
    const v = vById.get(String(l.variantId));
    const p = v ? pById.get(String(v.productId)) : undefined;
    if (!v || !p) {
      return {
        id: String(l.variantId),
        variantId: String(l.variantId),
        productSlug: "",
        name: "Item no longer available",
        sku: "",
        size: "",
        color: "",
        unitPrice: 0,
        mrp: 0,
        quantity: l.quantity,
        lineTotal: 0,
        notice: "This item is no longer available",
        unavailable: true,
      };
    }
    const a = aById.get(String(v._id));
    let notice: string | undefined;
    let unavailable = false;
    const max = effectiveMax(a, holds.get(String(v._id)) ?? 0);
    if (max === 0) {
      notice = "Out of stock";
      unavailable = true;
      issues.push(`${p.name} (${v.size}) is out of stock`);
    } else if (l.quantity > max) {
      notice = `Only ${max} available`;
      issues.push(`Only ${max} of ${p.name} (${v.size}) available`);
    } else if (l.priceAtAdd !== v.price.selling) {
      notice =
        l.priceAtAdd > v.price.selling
          ? "Price dropped since you added it"
          : "Price changed since you added it";
    }
    return {
      id: String(v._id),
      variantId: String(v._id),
      productSlug: p.slug,
      name: p.name,
      sku: v.sku,
      size: v.size,
      color: v.color,
      imagePublicId: p.primaryImagePublicId ?? undefined,
      unitPrice: v.price.selling,
      mrp: v.price.mrp,
      quantity: l.quantity,
      lineTotal: v.price.selling * l.quantity,
      notice,
      unavailable,
      madeToOrderDays: a?.status === "MADE_TO_ORDER" ? a.leadDays : undefined,
      customisation: l.customisation,
    };
  });

  let rule: CouponRule | null = null;
  let couponMessage: string | undefined;
  if (cart.couponCode) {
    try {
      rule = (await lookupCoupon(cart.couponCode, opts.ownerUserId)).rule;
    } catch (e) {
      couponMessage = e instanceof AppError ? e.message : "Coupon could not be applied";
    }
  }

  const priced = lines.filter((l) => !l.unavailable);
  const taxByVariant = new Map(
    variants.map((v) => [String(v._id), v.price.taxRateBps ?? 0]),
  );
  if (rule) {
    const sub = priced.reduce((n, l) => n + l.lineTotal, 0);
    const r = evaluateCoupon(rule, sub);
    if (!r.ok) {
      couponMessage = r.reason;
      rule = null;
    }
  }
  const pricing = computePricing({
    lines: priced.map((l) => ({
      variantId: l.variantId,
      quantity: l.quantity,
      mrp: l.mrp,
      selling: l.unitPrice,
      taxRateBps: taxByVariant.get(l.variantId) ?? 0,
    })),
    coupon: rule,
    paymentMethod: opts.paymentMethod,
  });

  return {
    pricedLines: pricing.lines.map((l) => ({
      ...l,
      taxRateBps: taxByVariant.get(l.variantId) ?? 0,
    })),
    lines,
    itemCount: lines.reduce((n, l) => n + l.quantity, 0),
    subtotal: pricing.subtotal,
    mrpTotal: pricing.mrpTotal,
    savings: pricing.productSavings + pricing.couponDiscount,
    couponCode: rule?.code,
    couponDiscount: pricing.couponDiscount,
    couponMessage,
    shipping: pricing.shipping,
    codFee: pricing.codFee,
    total: pricing.total,
    taxIncluded: pricing.taxIncluded,
    freeShippingRemaining: pricing.freeShippingRemaining,
    issues,
  };
}

export async function getCartView(
  owner: CartOwner | null,
  opts: { paymentMethod?: PaymentMethod } = {},
) {
  if (!owner) return buildCartView({ lines: [], couponCode: undefined });
  await connectToDatabase();
  const cart = await CartModel.findOne(ownerFilter(owner)).lean();
  return buildCartView(cart ?? { lines: [], couponCode: undefined }, {
    ...opts,
    ownerUserId: owner.userId,
  });
}
