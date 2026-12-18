import "server-only";
import { AppError } from "@/lib/api/errors";
import { connectToDatabase } from "@/lib/db/mongoose";
import {
  InvoiceModel,
  OrderModel,
  ReturnRequestModel,
  ShipmentModel,
  type Order,
} from "@/models";
import { toObjectId } from "@/modules/catalogue/catalogue.service";
import { CANCELLABLE, ORDER_POLICY } from "./constants";

export function toOrderView(o: Order) {
  const returnUntil =
    o.status === "DELIVERED" && o.deliveredAt
      ? new Date(o.deliveredAt.getTime() + ORDER_POLICY.returnWindowDays * 86_400_000)
      : null;
  return {
    id: String(o._id),
    orderNumber: o.orderNumber,
    status: o.status,
    paymentMethod: o.paymentMethod,
    paymentStatus: o.paymentStatus,
    items: o.items.map((i) => ({
      id: String(i._id),
      productId: String(i.productId),
      name: i.name,
      sku: i.sku,
      size: i.size,
      color: i.color,
      imagePublicId: i.imagePublicId,
      quantity: i.quantity,
      unitPrice: i.unitPrice,
      mrp: i.mrp,
      discount: i.discount,
      net: i.net,
      returnedQuantity: i.returnedQuantity ?? 0,
    })),
    shippingAddress: o.shippingAddress,
    pricing: o.pricing,
    couponCode: o.couponCode,
    amountRefunded: o.amountRefunded,
    timeline: o.timeline.map((t) => ({ status: t.status, at: t.at, note: t.note })),
    createdAt: o.createdAt,
    confirmedAt: o.confirmedAt,
    deliveredAt: o.deliveredAt,
    cancelledAt: o.cancelledAt,
    cancelReason: o.cancelReason,
    expiresAt: o.expiresAt,
    canCancel: (CANCELLABLE as readonly string[]).includes(o.status),
    returnableUntil:
      returnUntil && returnUntil.getTime() > Date.now() ? returnUntil : null,
  };
}

export async function listOrdersForUser(userId: string, page = 1, pageSize = 10) {
  await connectToDatabase();
  const filter = { userId: toObjectId(userId) };
  const [rows, total] = await Promise.all([
    OrderModel.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .lean(),
    OrderModel.countDocuments(filter),
  ]);
  return { orders: rows.map(toOrderView), total, page, pageSize };
}

/** Everything the order page needs. The owner id is part of the lookup, so another customer's order is simply "not found". */
export async function getOrderDetailForUser(userId: string, orderNumber: string) {
  await connectToDatabase();
  const order = await OrderModel.findOne({
    orderNumber,
    userId: toObjectId(userId),
  }).lean();
  if (!order) throw new AppError("NOT_FOUND", "Order not found");
  const [shipments, returns, invoice] = await Promise.all([
    ShipmentModel.find({ orderId: order._id }).sort({ createdAt: -1 }).lean(),
    ReturnRequestModel.find({ orderId: order._id }).sort({ createdAt: -1 }).lean(),
    InvoiceModel.findOne({ orderId: order._id }).lean(),
  ]);
  return {
    order: toOrderView(order),
    shipments: shipments.map((s) => ({
      id: String(s._id),
      carrier: s.carrier,
      awb: s.awb,
      trackingUrl: s.trackingUrl,
      status: s.status,
      events: s.events,
    })),
    returns: returns.map((r) => ({
      id: String(r._id),
      status: r.status,
      items: r.items.map((i) => ({
        itemId: String(i.itemId),
        quantity: i.quantity,
        reason: i.reason,
      })),
      refundAmount: r.refundAmount,
      staffNote: r.staffNote,
      createdAt: r.createdAt,
    })),
    invoiceNumber: invoice?.invoiceNumber ?? null,
  };
}

export async function getInvoiceForUser(userId: string, orderNumber: string) {
  await connectToDatabase();
  const order = await OrderModel.findOne(
    { orderNumber, userId: toObjectId(userId) },
    { _id: 1 },
  ).lean();
  if (!order) throw new AppError("NOT_FOUND", "Order not found");
  const invoice = await InvoiceModel.findOne({ orderId: order._id }).lean();
  if (!invoice) throw new AppError("NOT_FOUND", "Invoice is not available yet");
  return invoice;
}

export async function listOrdersForStaff(opts: {
  status?: string;
  q?: string;
  page?: number;
  pageSize?: number;
}) {
  await connectToDatabase();
  const page = opts.page ?? 1;
  const pageSize = opts.pageSize ?? 25;
  const filter: Record<string, unknown> = {};
  if (opts.status) filter.status = opts.status;
  if (opts.q) {
    const q = opts.q
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "");
    if (q) filter.orderNumber = { $regex: `^${q}` };
  }
  const [rows, total] = await Promise.all([
    OrderModel.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .lean(),
    OrderModel.countDocuments(filter),
  ]);
  return { orders: rows.map(toOrderView), total, page, pageSize };
}

export async function getOrderDetailForStaff(orderNumber: string) {
  await connectToDatabase();
  const order = await OrderModel.findOne({ orderNumber }).lean();
  if (!order) throw new AppError("NOT_FOUND", "Order not found");
  const detail = await getOrderDetailForUser(String(order.userId), orderNumber);
  return detail;
}
