"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { apiFetch } from "@/lib/api/client";
import { toast } from "@/stores/toast-store";

type Shipment = { id: string; status: string };
type Refund = { id: string; status: string; amount: number };

function useStaffAction(orderNumber: string) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function act(body: Record<string, unknown>, done: string) {
    setBusy(true);
    try {
      await apiFetch(`/api/v1/admin/orders/${orderNumber}/actions`, {
        method: "POST",
        json: body,
      });
      toast.success(done);
      router.refresh();
      return true;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Action failed");
      return false;
    } finally {
      setBusy(false);
    }
  }
  return { busy, act };
}

export function AdminOrderActions({
  orderNumber,
  status,
  canCancel,
  refundable,
  paid,
  shipments,
  refunds,
}: {
  orderNumber: string;
  status: string;
  canCancel: boolean;
  /** Paise still refundable. */
  refundable: number;
  paid: boolean;
  shipments: Shipment[];
  refunds: Refund[];
}) {
  const { busy, act } = useStaffAction(orderNumber);
  const [ship, setShip] = useState({ carrier: "", awb: "", trackingUrl: "" });
  const [reason, setReason] = useState("");
  const [refund, setRefund] = useState({ rupees: "", reason: "" });
  const [event, setEvent] = useState({ status: "IN_TRANSIT", location: "" });
  const live = shipments.find((s) => s.status !== "DELIVERED" && s.status !== "RTO");

  return (
    <div className="space-y-8">
      {status === "CONFIRMED" ? (
        <Button
          disabled={busy}
          onClick={() => act({ action: "process" }, "Moved to processing")}
        >
          Start processing
        </Button>
      ) : null}

      {status === "PROCESSING" ? (
        <form
          className="border-line bg-surface grid gap-4 rounded-lg border p-5 sm:grid-cols-3"
          onSubmit={(e) => {
            e.preventDefault();
            void act(
              {
                action: "ship",
                carrier: ship.carrier,
                awb: ship.awb,
                trackingUrl: ship.trackingUrl || undefined,
              },
              "Marked as shipped",
            );
          }}
        >
          <h3 className="font-heading text-lg sm:col-span-3">Hand to courier</h3>
          <Field id="s-carrier" label="Courier">
            <Input
              id="s-carrier"
              value={ship.carrier}
              onChange={(e) => setShip({ ...ship, carrier: e.target.value })}
              required
            />
          </Field>
          <Field id="s-awb" label="AWB number">
            <Input
              id="s-awb"
              value={ship.awb}
              onChange={(e) => setShip({ ...ship, awb: e.target.value })}
              required
            />
          </Field>
          <Field id="s-url" label="Tracking link (optional)">
            <Input
              id="s-url"
              type="url"
              value={ship.trackingUrl}
              onChange={(e) => setShip({ ...ship, trackingUrl: e.target.value })}
            />
          </Field>
          <div className="sm:col-span-3">
            <Button type="submit" disabled={busy}>
              Mark as shipped
            </Button>
          </div>
        </form>
      ) : null}

      {live ? (
        <form
          className="border-line bg-surface flex flex-wrap items-end gap-4 rounded-lg border p-5"
          onSubmit={(e) => {
            e.preventDefault();
            void act(
              {
                action: "track",
                shipmentId: live.id,
                status: event.status,
                location: event.location || undefined,
              },
              "Tracking updated",
            );
          }}
        >
          <Field id="t-status" label="Courier update">
            <select
              id="t-status"
              className="border-line bg-surface h-11 rounded-md border px-3 text-sm"
              value={event.status}
              onChange={(e) => setEvent({ ...event, status: e.target.value })}
            >
              <option value="IN_TRANSIT">In transit</option>
              <option value="OUT_FOR_DELIVERY">Out for delivery</option>
              <option value="DELIVERED">Delivered</option>
              <option value="RTO">Returned to origin</option>
            </select>
          </Field>
          <Field id="t-loc" label="Location (optional)">
            <Input
              id="t-loc"
              value={event.location}
              onChange={(e) => setEvent({ ...event, location: e.target.value })}
            />
          </Field>
          <Button type="submit" variant="outline" disabled={busy}>
            Add update
          </Button>
        </form>
      ) : null}

      {paid && refundable > 0 ? (
        <form
          className="border-line bg-surface flex flex-wrap items-end gap-4 rounded-lg border p-5"
          onSubmit={(e) => {
            e.preventDefault();
            void act(
              {
                action: "refund",
                amount: Math.round(Number(refund.rupees) * 100),
                reason: refund.reason,
                idempotencyKey: crypto.randomUUID(),
              },
              "Refund recorded",
            ).then((ok) => ok && setRefund({ rupees: "", reason: "" }));
          }}
        >
          <Field
            id="r-amt"
            label={`Refund amount in ₹ (up to ${(refundable / 100).toFixed(2)})`}
          >
            <Input
              id="r-amt"
              inputMode="decimal"
              value={refund.rupees}
              onChange={(e) => setRefund({ ...refund, rupees: e.target.value })}
              required
            />
          </Field>
          <Field id="r-why" label="Reason">
            <Input
              id="r-why"
              value={refund.reason}
              onChange={(e) => setRefund({ ...refund, reason: e.target.value })}
              required
              minLength={3}
            />
          </Field>
          <Button type="submit" variant="outline" disabled={busy}>
            Refund
          </Button>
        </form>
      ) : null}

      {refunds.some((r) => r.status === "FAILED" || r.status === "PENDING") ? (
        <ul className="space-y-2 text-sm">
          {refunds
            .filter((r) => r.status === "FAILED" || r.status === "PENDING")
            .map((r) => (
              <li key={r.id} className="flex items-center gap-3">
                <span>
                  ₹{(r.amount / 100).toFixed(2)} refund{" "}
                  {r.status === "FAILED"
                    ? "failed at the provider"
                    : "waiting for payout"}
                </span>
                {r.status === "FAILED" ? (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() =>
                      act({ action: "retry-refund", refundId: r.id }, "Refund retried")
                    }
                  >
                    Retry
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() =>
                      act(
                        { action: "mark-refund-paid", refundId: r.id },
                        "Marked as paid out",
                      )
                    }
                  >
                    Mark paid out
                  </Button>
                )}
              </li>
            ))}
        </ul>
      ) : null}

      {canCancel ? (
        <form
          className="flex flex-wrap items-end gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (
              confirm(
                "Cancel this order? Stock is returned and any online payment is refunded.",
              )
            ) {
              void act({ action: "cancel", reason }, "Order cancelled");
            }
          }}
        >
          <Field id="c-why" label="Cancel order: reason">
            <Input
              id="c-why"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              minLength={3}
              required
            />
          </Field>
          <Button type="submit" variant="outline" disabled={busy}>
            Cancel order
          </Button>
        </form>
      ) : null}
    </div>
  );
}

export function ReturnActions({ id, status }: { id: string; status: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  async function go(action: "approve" | "reject" | "receive", restock = false) {
    setBusy(true);
    try {
      await apiFetch(`/api/v1/admin/returns/${id}`, {
        method: "POST",
        json: { action, note: note || undefined, restock },
      });
      toast.success("Return updated");
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Action failed");
    } finally {
      setBusy(false);
    }
  }
  if (status === "REQUESTED") {
    return (
      <div className="mt-3 flex flex-wrap items-end gap-3">
        <Field id={`rn-${id}`} label="Note to customer">
          <Input id={`rn-${id}`} value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
        <Button size="sm" disabled={busy} onClick={() => go("approve")}>
          Approve
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={busy || !note}
          onClick={() => go("reject")}
        >
          Reject (needs a note)
        </Button>
      </div>
    );
  }
  if (status === "APPROVED") {
    return (
      <div className="mt-3 flex gap-3">
        <Button size="sm" disabled={busy} onClick={() => go("receive", true)}>
          Received: refund and restock
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={busy}
          onClick={() => go("receive", false)}
        >
          Received: refund, do not restock
        </Button>
      </div>
    );
  }
  return null;
}
