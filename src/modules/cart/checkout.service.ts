import "server-only";
import { createHash } from "node:crypto";
import { AppError } from "@/lib/api/errors";
import { connectToDatabase } from "@/lib/db/mongoose";
import { InventoryReservationModel } from "@/models";
import { releaseReservations, reserveStock } from "@/modules/inventory/inventory.service";
import { PRICING, type PaymentMethod } from "@/modules/pricing/constants";
import {
  getOrCreateCart,
  buildCartView,
  type CartOwner,
  getCartView,
} from "./cart.service";

/** What the checkout screen shows: totals plus anything that blocks paying. */
export async function quoteCheckout(
  owner: CartOwner | null,
  paymentMethod: PaymentMethod = "ONLINE",
) {
  const view = await getCartView(owner, { paymentMethod });
  const issues = [...view.issues];
  if (view.lines.length === 0) issues.push("Your bag is empty");
  if (paymentMethod === "COD" && view.total > PRICING.codMaxOrderValue) {
    issues.push("Cash on delivery is not available for orders this large");
  }
  return { view, issues, canCheckout: issues.length === 0 };
}

/**
 * Hold the stock for the bag while the customer pays. Re-entering checkout with the same
 * bag keeps the same hold; changing the bag releases the old hold first.
 */
export async function reserveForCheckout(
  userId: string,
  paymentMethod: PaymentMethod = "ONLINE",
) {
  const owner: CartOwner = { userId };
  const cart = await getOrCreateCart(owner);
  const view = await buildCartView(cart, { paymentMethod, ownerUserId: userId });
  const issues = [...view.issues];
  if (view.lines.length === 0) issues.push("Your bag is empty");
  if (paymentMethod === "COD" && view.total > PRICING.codMaxOrderValue) {
    issues.push("Cash on delivery is not available for orders this large");
  }
  if (issues.length > 0) throw new AppError("CONFLICT", issues[0]!, issues);

  const referenceId = String(cart._id);
  const fingerprint = createHash("sha256")
    .update(
      cart.lines
        .map((l) => `${l.variantId}:${l.quantity}`)
        .sort()
        .join("|"),
    )
    .digest("hex")
    .slice(0, 24);
  const key = `chk:${referenceId}:${fingerprint}`;

  await connectToDatabase();
  const live = await InventoryReservationModel.findOne(
    { referenceType: "checkout", referenceId, status: "ACTIVE" },
    { idempotencyKey: 1 },
  ).lean();
  if (live && live.idempotencyKey !== key) {
    await releaseReservations({ referenceType: "checkout", referenceId }, "Bag changed");
  }

  const reservations = await reserveStock({
    items: cart.lines.map((l) => ({
      variantId: String(l.variantId),
      quantity: l.quantity,
    })),
    referenceType: "checkout",
    referenceId,
    idempotencyKey: key,
  });
  const expiresAt = new Date(Math.min(...reservations.map((r) => r.expiresAt.getTime())));
  return { cartId: referenceId, reservations, expiresAt, view };
}

/** Customer left checkout: give the stock back straight away. */
export async function cancelCheckout(userId: string) {
  const cart = await getOrCreateCart({ userId });
  return releaseReservations(
    { referenceType: "checkout", referenceId: String(cart._id) },
    "Checkout abandoned",
  );
}
