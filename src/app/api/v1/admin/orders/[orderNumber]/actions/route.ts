import { z } from "zod";
import { AppError } from "@/lib/api/errors";
import { route } from "@/lib/api/handler";
import { ok, readJson } from "@/lib/api/response";
import { recordAudit } from "@/modules/admin/audit.service";
import { requireApiStaff } from "@/modules/auth/api-guards";
import {
  addTrackingEvent,
  createShipment,
  startProcessing,
} from "@/modules/orders/fulfilment.service";
import { cancelOrder } from "@/modules/orders/order.service";
import { getOrderDetailForStaff } from "@/modules/orders/order-views";
import {
  adminCancelSchema,
  adminRefundSchema,
  shipSchema,
  trackingEventSchema,
} from "@/modules/orders/schemas";
import {
  markRefundPaidManually,
  refundOrder,
  retryRefund,
} from "@/modules/orders/refund.service";

const actionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("process") }),
  z.object({ action: z.literal("ship"), ...shipSchema.shape }),
  z.object({
    action: z.literal("track"),
    shipmentId: z.string().regex(/^[a-f0-9]{24}$/i),
    ...trackingEventSchema.shape,
  }),
  z.object({ action: z.literal("cancel"), ...adminCancelSchema.shape }),
  z.object({ action: z.literal("refund"), ...adminRefundSchema.shape }),
  z.object({
    action: z.literal("retry-refund"),
    refundId: z.string().regex(/^[a-f0-9]{24}$/i),
  }),
  z.object({
    action: z.literal("mark-refund-paid"),
    refundId: z.string().regex(/^[a-f0-9]{24}$/i),
  }),
]);

/** One endpoint for staff order actions; each action is checked against the staff member's permission. */
export const POST = route<RouteContext<"/api/v1/admin/orders/[orderNumber]/actions">>(
  async (request, ctx) => {
    const staff = await requireApiStaff("orders.write");
    const { orderNumber } = await ctx.params;
    const body = actionSchema.parse(await readJson(request));
    const { order } = await getOrderDetailForStaff(orderNumber);

    switch (body.action) {
      case "process":
        await startProcessing(order.id, staff.id);
        break;
      case "ship":
        await createShipment(
          order.id,
          { carrier: body.carrier, awb: body.awb, trackingUrl: body.trackingUrl },
          staff.id,
        );
        break;
      case "track":
        await addTrackingEvent(
          body.shipmentId,
          { status: body.status, location: body.location, note: body.note },
          staff.id,
        );
        break;
      case "cancel":
        await cancelOrder({ orderId: order.id, reason: body.reason, staffId: staff.id });
        break;
      case "refund":
        await refundOrder({
          orderId: order.id,
          amount: body.amount,
          reason: body.reason,
          idempotencyKey: `admin:${order.id}:${body.idempotencyKey}`,
          actorId: staff.id,
        });
        break;
      case "retry-refund":
        await retryRefund(body.refundId, staff.id);
        break;
      case "mark-refund-paid":
        await markRefundPaidManually(body.refundId);
        break;
      default:
        throw new AppError("VALIDATION_ERROR", "Unknown action");
    }
    await recordAudit({
      actor: staff,
      action: `order.${body.action}`,
      entityType: "order",
      entityId: orderNumber,
      summary: `Order ${orderNumber}: ${body.action}`,
      meta: body.action === "refund" ? { amount: body.amount } : undefined,
    });
    return ok(await getOrderDetailForStaff(orderNumber), "Done");
  },
);
