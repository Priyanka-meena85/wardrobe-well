import "server-only";
import { AppError } from "@/lib/api/errors";
import { connectToDatabase } from "@/lib/db/mongoose";
import { OrderModel, PaymentModel, ShipmentModel, UserModel } from "@/models";
import { toObjectId } from "@/modules/catalogue/catalogue.service";
import { pointsForOrderTotal } from "@/modules/loyalty/loyalty";
import { notifyOrder } from "@/modules/notifications/events";
import type { ShipmentStatus } from "./constants";

const push = (status: string, by?: string, note?: string) => ({
  status,
  at: new Date(),
  by: by ? toObjectId(by) : undefined,
  note,
});

/** CONFIRMED -> PROCESSING. One conditional update: a concurrent cancel and this have one winner. */
export async function startProcessing(orderId: string, staffId: string) {
  await connectToDatabase();
  const r = await OrderModel.findOneAndUpdate(
    { _id: toObjectId(orderId), status: "CONFIRMED" },
    { $set: { status: "PROCESSING" }, $push: { timeline: push("PROCESSING", staffId) } },
    { returnDocument: "after" },
  ).lean();
  if (!r) throw new AppError("CONFLICT", "Only confirmed orders can move to processing");
  return r;
}

/**
 * Hand the parcel to a courier. Requires the order to be in processing and records the
 * courier and AWB. (A Shiprocket booking adapter plugs in here once credentials exist; for now
 * staff books with the courier and enters the AWB.)
 */
export async function createShipment(
  orderId: string,
  input: { carrier: string; awb: string; trackingUrl?: string },
  staffId: string,
) {
  await connectToDatabase();
  const id = toObjectId(orderId);
  const moved = await OrderModel.findOneAndUpdate(
    { _id: id, status: "PROCESSING" },
    {
      $set: { status: "SHIPPED" },
      $push: { timeline: push("SHIPPED", staffId, `${input.carrier} ${input.awb}`) },
    },
    { returnDocument: "after" },
  ).lean();
  if (!moved) throw new AppError("CONFLICT", "Only orders in processing can be shipped");
  try {
    const doc = await ShipmentModel.create({
      orderId: id,
      ...input,
      status: "CREATED",
      shippedAt: new Date(),
      events: [{ status: "CREATED", at: new Date(), note: "Handed to courier" }],
    });
    void notifyOrder(orderId, "SHIPPED", { carrier: input.carrier, awb: input.awb });
    return doc.toObject();
  } catch (e) {
    // Roll the status back so the order is not "shipped" without a shipment record.
    await OrderModel.updateOne(
      { _id: id, status: "SHIPPED" },
      { $set: { status: "PROCESSING" } },
    );
    if ((e as { code?: number }).code === 11000)
      throw new AppError("CONFLICT", "That AWB number is already in use");
    throw e;
  }
}

/** Courier scan. DELIVERED closes the order; COD cash is then recorded as collected. */
export async function addTrackingEvent(
  shipmentId: string,
  input: { status: ShipmentStatus; location?: string; note?: string },
  staffId?: string,
) {
  await connectToDatabase();
  const shipment = await ShipmentModel.findOneAndUpdate(
    { _id: toObjectId(shipmentId), status: { $nin: ["DELIVERED", "RTO"] } },
    {
      $set: {
        status: input.status,
        ...(input.status === "DELIVERED" ? { deliveredAt: new Date() } : {}),
      },
      $push: {
        events: {
          status: input.status,
          location: input.location,
          note: input.note,
          at: new Date(),
        },
      },
    },
    { returnDocument: "after" },
  ).lean();
  if (!shipment) throw new AppError("CONFLICT", "This shipment is already closed");

  if (input.status === "DELIVERED") {
    const order = await OrderModel.findOneAndUpdate(
      { _id: shipment.orderId, status: "SHIPPED" },
      {
        $set: { status: "DELIVERED", deliveredAt: new Date() },
        $push: { timeline: push("DELIVERED", staffId) },
      },
      { returnDocument: "after" },
    ).lean();
    if (order) void notifyOrder(String(order._id), "DELIVERED");
    if (order) {
      const points = pointsForOrderTotal(order.pricing?.total ?? 0);
      if (points > 0) {
        await UserModel.updateOne(
          { _id: order.userId },
          { $inc: { loyaltyPoints: points } },
        );
      }
    }
    if (order?.paymentMethod === "COD") {
      await OrderModel.updateOne(
        { _id: order._id },
        { $set: { paymentStatus: "COD_COLLECTED" } },
      );
      await PaymentModel.updateOne(
        { orderId: order._id, provider: "COD" },
        { $set: { status: "COLLECTED", capturedAt: new Date() } },
      );
    }
  }
  return shipment;
}

export async function getShipments(orderId: string) {
  await connectToDatabase();
  return ShipmentModel.find({ orderId: toObjectId(orderId) })
    .sort({ createdAt: -1 })
    .lean();
}
