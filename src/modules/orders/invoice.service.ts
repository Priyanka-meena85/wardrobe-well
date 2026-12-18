import "server-only";
import { getServerEnv } from "@/config/env";
import { connectToDatabase } from "@/lib/db/mongoose";
import { InvoiceModel, nextSequence, type Order } from "@/models";

/** Indian financial year label for a date, e.g. 15 Jun 2026 -> "2627". */
export function financialYear(d: Date): string {
  const y = d.getUTCFullYear();
  const start = d.getUTCMonth() >= 3 ? y : y - 1; // April starts the year
  return `${String(start).slice(2)}${String(start + 1).slice(2)}`;
}

/**
 * Written once when an order is confirmed. Safe to call again: the unique order id
 * returns the existing invoice instead of burning a number.
 */
export async function createInvoiceForOrder(order: Order) {
  await connectToDatabase();
  const existing = await InvoiceModel.findOne({ orderId: order._id }).lean();
  if (existing) return existing;

  const env = getServerEnv();
  const issuedAt = order.confirmedAt ?? new Date();
  const fy = financialYear(issuedAt);
  const intraState =
    env.SELLER_STATE.trim().toLowerCase() ===
    (order.shippingAddress.state ?? "").trim().toLowerCase();

  const lines = order.items.map((i) => {
    const taxableValue = i.net - i.taxIncluded;
    const half = Math.floor(i.taxIncluded / 2);
    return {
      name: i.name,
      sku: i.sku,
      hsn: i.hsn,
      quantity: i.quantity,
      unitPrice: i.unitPrice,
      discount: i.discount,
      taxableValue,
      taxRateBps: i.taxRateBps,
      cgst: intraState ? half : 0,
      sgst: intraState ? i.taxIncluded - half : 0,
      igst: intraState ? 0 : i.taxIncluded,
      total: i.net,
    };
  });

  // The sequence is claimed first; if a concurrent writer wins the unique order id, ours is discarded.
  const seq = await nextSequence(`invoice:${fy}`);
  const invoiceNumber = `WW/${fy}/${String(seq).padStart(6, "0")}`;
  try {
    const doc = await InvoiceModel.create({
      invoiceNumber,
      orderId: order._id,
      userId: order.userId,
      issuedAt,
      seller: {
        name: env.SELLER_NAME,
        gstin: env.SELLER_GSTIN,
        address: env.SELLER_ADDRESS,
      },
      billTo: {
        name: order.shippingAddress.name,
        line1: order.shippingAddress.line1,
        line2: order.shippingAddress.line2,
        city: order.shippingAddress.city,
        state: order.shippingAddress.state,
        pincode: order.shippingAddress.pincode,
      },
      lines,
      shipping: order.pricing?.shipping ?? 0,
      codFee: order.pricing?.codFee ?? 0,
      total: order.pricing?.total ?? 0,
      intraState,
    });
    return doc.toObject();
  } catch (e) {
    if ((e as { code?: number }).code === 11000) {
      const won = await InvoiceModel.findOne({ orderId: order._id }).lean();
      if (won) return won;
    }
    throw e;
  }
}

export async function getInvoiceForOrder(orderId: string) {
  await connectToDatabase();
  return InvoiceModel.findOne({ orderId }).lean();
}
