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
              className="flex flex-wrap items-center gap-2 rounded-xl bg-neutral-50 px-4 py-3"
            >
              <Truck className="size-4 text-neutral-400" aria-hidden />
              <span className="font-medium text-neutral-900">{shipment.carrier}</span>
              {shipment.trackingNumber && (
                <span className="text-neutral-600">{shipment.trackingNumber}</span>
              )}
              {shipment.trackingUrl && (
                <a
                  href={shipment.trackingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-rose-700 underline-offset-4 hover:underline"
                >
                  Track
                </a>
              )}
              <span className="text-xs text-neutral-400">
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
        <h3 className="text-sm font-medium text-neutral-900">Fulfillment status</h3>
        {nextStatuses.length === 0 ? (
          <p className="text-sm text-neutral-500">
            Terminal state — no further transitions.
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
                  status === "CANCELLED" ? "border-rose-300 text-rose-700 hover:bg-rose-50" : undefined
                }
              >
                {statusPending && <Loader2 className="animate-spin" aria-hidden />}
                {STATUS_LABELS[status] ?? status}
              </Button>
            ))}
          </div>
        )}
        {paymentStatus !== "PAID" && fulfillmentStatus !== "CANCELLED" && (
          <p className="text-xs text-neutral-400">
            Fulfillment moves (except cancel) unlock once payment is verified.
          </p>
        )}
      </div>

      <form onSubmit={handleTracking} className="space-y-3 border-t border-neutral-100 pt-4">
        <h3 className="text-sm font-medium text-neutral-900">
          Tracking {latestShipment && <span className="font-normal text-neutral-400">(update existing shipment)</span>}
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
            Tracking URL <span className="font-normal text-neutral-400">(optional)</span>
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
          <p className="text-xs text-neutral-400">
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
