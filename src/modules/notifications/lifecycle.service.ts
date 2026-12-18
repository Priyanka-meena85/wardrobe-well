import "server-only";
import { connectToDatabase } from "@/lib/db/mongoose";
import { z } from "zod";
import { AppError } from "@/lib/api/errors";
import {
  BackInStockModel,
  CartModel,
  OrderModel,
  ProductModel,
  ProductVariantModel,
  UserModel,
} from "@/models";
import { emailSchema } from "@/modules/auth/schemas";
import { toObjectId } from "@/modules/catalogue/catalogue.service";
import { getPublicAvailability } from "@/modules/inventory/inventory.service";
import { enqueueEmail } from "./outbox.service";

export const backInStockSchema = z.object({
  variantId: z.string().regex(/^[a-f0-9]{24}$/i),
  email: emailSchema,
});

/** "Tell me when it is back". Only for variants that really are out of stock right now. */
export async function requestBackInStock(input: z.infer<typeof backInStockSchema>) {
  await connectToDatabase();
  const v = await ProductVariantModel.findById(toObjectId(input.variantId)).lean();
  if (!v) throw new AppError("NOT_FOUND", "Item not found");
  const [a] = await getPublicAvailability([input.variantId]);
  if (a?.purchasable) throw new AppError("CONFLICT", "This item is available right now");
  try {
    await BackInStockModel.create({
      email: input.email,
      variantId: v._id,
      productId: v.productId,
    });
  } catch (e) {
    if ((e as { code?: number }).code !== 11000) throw e;
    // Already waiting: re-arm in case they were told before and it sold out again.
    await BackInStockModel.updateOne(
      { email: input.email, variantId: v._id },
      { $unset: { notifiedAt: 1 } },
    );
  }
}

/** Email everyone waiting on a variant that is purchasable again. Each person is told once per restock. */
export async function notifyBackInStock(limit = 200) {
  await connectToDatabase();
  const waiting = await BackInStockModel.find({ notifiedAt: { $exists: false } })
    .limit(limit)
    .lean();
  if (waiting.length === 0) return 0;
  const ids = [...new Set(waiting.map((w) => String(w.variantId)))];
  const avail = new Map(
    (await getPublicAvailability(ids)).map((a) => [a.variantId, a.purchasable]),
  );
  const variants = new Map(
    (await ProductVariantModel.find({ _id: { $in: ids } }).lean()).map((v) => [
      String(v._id),
      v,
    ]),
  );
  const products = new Map(
    (
      await ProductModel.find(
        { _id: { $in: [...new Set(waiting.map((w) => w.productId))] } },
        { name: 1, slug: 1 },
      ).lean()
    ).map((p) => [String(p._id), p]),
  );
  let sent = 0;
  for (const w of waiting) {
    if (!avail.get(String(w.variantId))) continue;
    const claimed = await BackInStockModel.findOneAndUpdate(
      { _id: w._id, notifiedAt: { $exists: false } },
      { $set: { notifiedAt: new Date() } },
    ).lean();
    if (!claimed) continue;
    const v = variants.get(String(w.variantId));
    const p = products.get(String(w.productId));
    await enqueueEmail({
      template: "BACK_IN_STOCK",
      to: w.email,
      key: `bis:${w._id}:${Date.now()}`,
      payload: { productName: p?.name, slug: p?.slug, size: v?.size, color: v?.color },
    });
    sent++;
  }
  return sent;
}

/**
 * One reminder per bag: signed-in customers whose bag has sat untouched for a while and who have
 * not ordered since. The reminder flag is set first so the sweep can never email twice.
 */
export async function remindAbandonedCarts(
  opts: { idleHours?: number; maxAgeHours?: number; limit?: number; now?: Date } = {},
) {
  await connectToDatabase();
  const now = opts.now ?? new Date();
  const idle = new Date(now.getTime() - (opts.idleHours ?? 2) * 3_600_000);
  const oldest = new Date(now.getTime() - (opts.maxAgeHours ?? 72) * 3_600_000);
  const carts = await CartModel.find({
    userId: { $exists: true },
    "lines.0": { $exists: true },
    updatedAt: { $lte: idle, $gte: oldest },
    abandonedReminderAt: { $exists: false },
  })
    .limit(opts.limit ?? 200)
    .lean();
  let n = 0;
  for (const c of carts) {
    const recentOrder = await OrderModel.exists({
      userId: c.userId,
      createdAt: { $gte: c.updatedAt },
    });
    const claimed = await CartModel.findOneAndUpdate(
      { _id: c._id, abandonedReminderAt: { $exists: false } },
      { $set: { abandonedReminderAt: now } },
      { timestamps: false },
    ).lean();
    if (!claimed || recentOrder) continue;
    const u = await UserModel.findOne(
      { _id: c.userId, status: "ACTIVE" },
      { email: 1, name: 1 },
    ).lean();
    if (!u) continue;
    await enqueueEmail({
      template: "ABANDONED_CART",
      to: u.email,
      userId: String(u._id),
      key: `cart:${c._id}:${c.updatedAt.getTime()}`,
      payload: { name: u.name.split(" ")[0] },
    });
    n++;
  }
  return n;
}
