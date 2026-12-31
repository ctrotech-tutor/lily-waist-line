import { Check, Truck, XCircle } from "lucide-react";

import { cn } from "@/lib/utils";

import type { OrderDetail } from "../types";

interface TrackingTimelineProps {
  order: Pick<
    OrderDetail,
    "createdAt" | "paidAt" | "fulfilledAt" | "paymentStatus" | "fulfillmentStatus" | "shipments"
  >;
}

interface Step {
  label: string;
  detail?: string;
  state: "done" | "current" | "upcoming";
}

function formatDate(value: string | null): string | undefined {
  if (!value) return undefined;
  return new Date(value).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/** Vertical order journey: placed → paid → shipped → delivered. */
export function TrackingTimeline({ order }: TrackingTimelineProps) {
  if (order.fulfillmentStatus === "CANCELLED") {
    return (
      <div className="flex items-center gap-3 rounded-xl bg-neutral-100 px-4 py-3 text-sm text-neutral-600">
        <XCircle className="size-5 shrink-0 text-neutral-400" aria-hidden />
        This order was cancelled. If you paid and need help, please contact support.
      </div>
    );
  }

  const paid = order.paymentStatus === "PAID";
  const latestShipment = order.shipments[0];
  const shipped =
    order.fulfillmentStatus === "SHIPPED" ||
    order.fulfillmentStatus === "DELIVERED" ||
    Boolean(latestShipment?.shippedAt);
  const delivered =
    order.fulfillmentStatus === "DELIVERED" || Boolean(order.fulfilledAt);

  const steps: Step[] = [
    {
      label: "Order placed",
      detail: formatDate(order.createdAt),
      state: "done",
    },
    {
      label: paid ? "Payment verified" : "Awaiting payment",
      detail: formatDate(order.paidAt),
      state: paid ? "done" : "current",
    },
    {
      label: "Shipped",
      detail: latestShipment?.shippedAt
        ? `${latestShipment.carrier}${latestShipment.trackingNumber ? ` · ${latestShipment.trackingNumber}` : ""}`
        : undefined,
      state: shipped ? "done" : paid ? "current" : "upcoming",
    },
    {
      label: "Delivered",
      detail: formatDate(order.fulfilledAt ?? latestShipment?.deliveredAt ?? null),
      state: delivered ? "done" : shipped ? "current" : "upcoming",
    },
  ];

  return (
    <ol className="space-y-0">
      {steps.map((step, index) => (
        <li key={step.label} className="relative flex gap-4 pb-6 last:pb-0">
          {index < steps.length - 1 && (
            <span
              aria-hidden
              className={cn(
                "absolute left-[15px] top-9 h-[calc(100%-36px)] w-0.5",
                step.state === "done" ? "bg-rose-600" : "bg-neutral-200",
              )}
            />
          )}
          <span
            className={cn(
              "relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full ring-1",
              step.state === "done" && "bg-rose-700 text-white ring-rose-700",
              step.state === "current" && "bg-white text-rose-700 ring-2 ring-rose-600",
              step.state === "upcoming" && "bg-white text-neutral-300 ring-neutral-200",
            )}
          >
            {step.state === "done" ? (
              <Check className="size-4" aria-hidden />
            ) : (
              <Truck className="size-4" aria-hidden />
            )}
          </span>
          <span className="pt-1">
            <span
              className={cn(
                "block text-sm font-medium",
                step.state === "upcoming" ? "text-neutral-400" : "text-neutral-950",
              )}
            >
              {step.label}
            </span>
            {step.detail && <span className="block text-xs text-neutral-500">{step.detail}</span>}
          </span>
        </li>
      ))}
    </ol>
  );
}
