"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Truck } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { FulfillmentStatus } from "@/features/orders/policy";
import type { ShipmentSummary } from "@/features/orders/types";

import { addTrackingAction, updateFulfillmentAction } from "../actions-orders";

interface FulfillmentPanelProps {
  orderId: string;
  paymentStatus: string;
  fulfillmentStatus: string;
  /** Allowed next statuses from the server (policy-validated). */
  nextStatuses: readonly string[];
  shipments: ShipmentSummary[];
}

const STATUS_LABELS: Record<string, string> = {
  PROCESSING: "Processing",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancel order",
};

/**
 * Admin fulfillment controls: status transitions (policy-filtered) and
 * tracking entry. Tracking a PROCESSING order auto-advances it to SHIPPED.
 */
export function FulfillmentPanel({
  orderId,
  paymentStatus,
  fulfillmentStatus,
  nextStatuses,
  shipments,
}: FulfillmentPanelProps) {
  const router = useRouter();
  const [statusPending, setStatusPending] = React.useState(false);
  const [trackingPending, setTrackingPending] = React.useState(false);
  const [carrier, setCarrier] = React.useState("");
  const [trackingNumber, setTrackingNumber] = React.useState("");
  const [trackingUrl, setTrackingUrl] = React.useState("");

  const latestShipment = shipments[0];
  const trackingLocked =
    paymentStatus !== "PAID" ||
    fulfillmentStatus === "PENDING" ||
    fulfillmentStatus === "CANCELLED" ||
    fulfillmentStatus === "DELIVERED";

  const handleStatus = async (
    newStatus: Exclude<FulfillmentStatus, "PENDING">,
  ) => {
    setStatusPending(true);
    try {
      const result = await updateFulfillmentAction({ orderId, newStatus });
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success(`Order marked ${STATUS_LABELS[newStatus]?.toLowerCase() ?? newStatus}.`);
      router.refresh();
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setStatusPending(false);
    }
  };

  const handleTracking = async (event: React.FormEvent) => {
    event.preventDefault();
    setTrackingPending(true);
    try {
      const result = await addTrackingAction({
        orderId,
        carrier: carrier.trim(),
        trackingNumber: trackingNumber.trim(),
        trackingUrl: trackingUrl.trim() || undefined,
      });
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success("Tracking saved.");
      router.refresh();
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setTrackingPending(false);
    }
  };

  return (
    <div className="space-y-6">
      {shipments.length > 0 && (
        <ul className="space-y-2 text-sm">
          {shipments.map((shipment) => (
            <li
              key={shipment.id}
              className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-rose-800 bg-blush/40 px-4 py-3.5"
            >
              <Truck className="size-4 shrink-0 text-rose-400" aria-hidden />
              <span className="font-semibold tracking-tight text-neutral-950">{shipment.carrier}</span>
              {shipment.trackingNumber && (
                <span className="text-neutral-600">{shipment.trackingNumber}</span>
              )}
              {shipment.trackingUrl && (
                <a
                  href={shipment.trackingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex rounded-full bg-neutral-100 px-3 py-1 text-xs font-bold text-rose-300 shadow-sm ring-1 ring-rose-200 transition-all hover:bg-rose-900"
                >
                  Track
                </a>
              )}
              <span className="ml-auto rounded-full bg-neutral-100/70 px-2.5 py-0.5 text-xs font-semibold capitalize text-neutral-500 ring-1 ring-rose-100">
                {shipment.status.toLowerCase()}
                {shipment.shippedAt
                  ? ` · ${new Date(shipment.shippedAt).toLocaleDateString("en-US")}`
                  : ""}
              </span>
            </li>
          ))}
        </ul>
      )}

      <div className="space-y-2">
        <h3 className="text-sm font-bold uppercase tracking-[0.12em] text-neutral-500">Fulfillment status</h3>
        {nextStatuses.length === 0 ? (
          <p className="text-sm text-neutral-500">
            Terminal state. No further transitions.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {nextStatuses.map((status) => (
              <Button
                key={status}
                type="button"
                size="sm"
                variant={status === "CANCELLED" ? "outline" : "default"}
                disabled={statusPending}
                onClick={() =>
                  void handleStatus(status as Exclude<FulfillmentStatus, "PENDING">)
                }
                className={
                  status === "CANCELLED" ? "border-rose-300 text-rose-300 hover:bg-rose-900" : undefined
                }
              >
                {statusPending && <Loader2 className="animate-spin" aria-hidden />}
                {STATUS_LABELS[status] ?? status}
              </Button>
            ))}
          </div>
        )}
        {paymentStatus !== "PAID" && fulfillmentStatus !== "CANCELLED" && (
          <p className="text-xs leading-relaxed text-neutral-500">
            Fulfillment moves (except cancel) unlock once payment is verified.
          </p>
        )}
      </div>

      <form onSubmit={handleTracking} className="space-y-4 border-t border-rose-800/80 pt-5">
        <h3 className="text-sm font-bold uppercase tracking-[0.12em] text-neutral-500">
          Tracking {latestShipment && <span className="font-normal text-neutral-500">(update existing shipment)</span>}
        </h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="carrier">Carrier</Label>
            <Input
              id="carrier"
              value={carrier}
              onChange={(e) => setCarrier(e.target.value)}
              placeholder="e.g. USPS, DHL"
              disabled={trackingLocked}
              required={!trackingLocked}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="tracking-number">Tracking number</Label>
            <Input
              id="tracking-number"
              value={trackingNumber}
              onChange={(e) => setTrackingNumber(e.target.value)}
              placeholder="1Z999…"
              disabled={trackingLocked}
              required={!trackingLocked}
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="tracking-url">
            Tracking URL <span className="font-normal text-neutral-500">(optional)</span>
          </Label>
          <Input
            id="tracking-url"
            type="url"
            value={trackingUrl}
            onChange={(e) => setTrackingUrl(e.target.value)}
            placeholder="https://…"
            disabled={trackingLocked}
          />
        </div>
        {trackingLocked ? (
          <p className="rounded-2xl bg-cream px-4 py-3 text-xs leading-relaxed text-neutral-600 ring-1 ring-neutral-200">
            Tracking unlocks after payment verification and processing begins.
          </p>
        ) : (
          <Button type="submit" size="sm" disabled={trackingPending}>
            {trackingPending && <Loader2 className="animate-spin" aria-hidden />}
            Save tracking
          </Button>
        )}
      </form>
    </div>
  );
}
