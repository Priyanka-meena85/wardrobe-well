import "server-only";
import { expireReservations } from "@/modules/inventory/inventory.service";
import {
  expirePendingOrders,
  repairConfirmedOrders,
} from "@/modules/orders/order.service";
import { notifyBackInStock, remindAbandonedCarts } from "./lifecycle.service";
import { processOutbox } from "./outbox.service";

/**
 * Everything that must happen on a schedule. Each step is independent: one failing never stops
 * the others. Call it every few minutes from any scheduler (see POST /api/v1/internal/cron).
 */
export async function runScheduledJobs() {
  const steps: [string, () => Promise<unknown>][] = [
    ["expiredOrders", () => expirePendingOrders()],
    ["repairedOrders", () => repairConfirmedOrders()],
    ["expiredReservations", () => expireReservations()],
    ["backInStock", () => notifyBackInStock()],
    ["abandonedCarts", () => remindAbandonedCarts()],
    ["outbox", () => processOutbox()],
  ];
  const report: Record<string, unknown> = {};
  for (const [name, fn] of steps) {
    try {
      report[name] = await fn();
    } catch (e) {
      report[name] = { error: e instanceof Error ? e.message : "failed" };
    }
  }
  return report;
}
