import "server-only";
import { connectToDatabase } from "@/lib/db/mongoose";
import { OrderModel, UserModel } from "@/models";
import { toObjectId } from "@/modules/catalogue/catalogue.service";
import { enqueueEmail } from "./outbox.service";

type OrderEvent = "CONFIRMED" | "SHIPPED" | "DELIVERED" | "CANCELLED";
const TEMPLATE = {
  CONFIRMED: "ORDER_CONFIRMED",
  SHIPPED: "ORDER_SHIPPED",
  DELIVERED: "ORDER_DELIVERED",
  CANCELLED: "ORDER_CANCELLED",
} as const;

async function recipient(orderId: string) {
  await connectToDatabase();
  const order = await OrderModel.findById(toObjectId(orderId)).lean();
  if (!order) return null;
  const user = await UserModel.findById(order.userId, { email: 1, name: 1 }).lean();
  return user ? { order, user } : null;
}

/** Order status emails. Best effort and idempotent: calling twice for one event sends once. */
export async function notifyOrder(
  orderId: string,
  event: OrderEvent,
  extra: Record<string, unknown> = {},
) {
  try {
    const r = await recipient(orderId);
    if (!r) return;
    await enqueueEmail({
      template: TEMPLATE[event],
      to: r.user.email,
      userId: String(r.user._id),
      key: `order:${r.order.orderNumber}:${event}`,
      payload: {
        name: r.user.name.split(" ")[0],
        orderNumber: r.order.orderNumber,
        total: r.order.pricing?.total ?? 0,
        paymentMethod: r.order.paymentMethod,
        refunded: r.order.amountRefunded,
        ...extra,
      },
    });
  } catch (e) {
    console.error(
      "[notify] order event failed",
      event,
      e instanceof Error ? e.message : e,
    );
  }
}

export async function notifyRefund(orderId: string, refundId: string, amount: number) {
  try {
    const r = await recipient(orderId);
    if (!r) return;
    await enqueueEmail({
      template: "REFUND_PROCESSED",
      to: r.user.email,
      userId: String(r.user._id),
      key: `refund:${refundId}`,
      payload: { orderNumber: r.order.orderNumber, amount },
    });
  } catch (e) {
    console.error("[notify] refund failed", e instanceof Error ? e.message : e);
  }
}

export async function notifyReturn(
  orderId: string,
  returnId: string,
  status: string,
  note?: string,
) {
  try {
    const r = await recipient(orderId);
    if (!r) return;
    await enqueueEmail({
      template: "RETURN_UPDATE",
      to: r.user.email,
      userId: String(r.user._id),
      key: `return:${returnId}:${status}`,
      payload: { orderNumber: r.order.orderNumber, status, note },
    });
  } catch (e) {
    console.error("[notify] return failed", e instanceof Error ? e.message : e);
  }
}
