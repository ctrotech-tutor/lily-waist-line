import { Check, CreditCard, PackageCheck, ShoppingBag, Truck, XCircle, type LucideIcon } from "lucide-react";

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
  icon: LucideIcon;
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
      <div className="flex items-center gap-3 rounded-2xl border border-neutral-200 bg-cream px-4 py-3.5 text-sm leading-relaxed text-neutral-600">
        <XCircle className="size-5 shrink-0 text-neutral-500" aria-hidden />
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
      icon: ShoppingBag,
    },
    {
      label: paid ? "Payment verified" : "Awaiting payment",
      detail: formatDate(order.paidAt),
      state: paid ? "done" : "current",
      icon: CreditCard,
    },
    {
      label: "Shipped",
      detail: latestShipment?.shippedAt
        ? `${latestShipment.carrier}${latestShipment.trackingNumber ? ` · ${latestShipment.trackingNumber}` : ""}`
        : undefined,
      state: shipped ? "done" : paid ? "current" : "upcoming",
      icon: Truck,
    },
    {
      label: "Delivered",
      detail: formatDate(order.fulfilledAt ?? latestShipment?.deliveredAt ?? null),
      state: delivered ? "done" : shipped ? "current" : "upcoming",
      icon: PackageCheck,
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
                "absolute left-[17px] top-10 h-[calc(100%-40px)] w-0.5 rounded-full",
                step.state === "done" ? "bg-rose-700" : "bg-rose-900",
              )}
            />
          )}
          <span
            className={cn(
              "relative z-10 flex size-9 shrink-0 items-center justify-center rounded-full ring-1",
              step.state === "done" && "bg-rose-800 text-white shadow-soft ring-rose-800",
              step.state === "current" &&
                "bg-neutral-100 text-rose-300 ring-2 ring-rose-400 motion-safe:animate-pulse",
              step.state === "upcoming" && "bg-neutral-100 text-neutral-500 ring-neutral-200",
            )}
          >
            {step.state === "done" ? (
              <Check className="size-4" aria-hidden />
            ) : (
              <step.icon className="size-4" aria-hidden />
            )}
          </span>
          <span className="pt-1.5">
            <span
              className={cn(
                "block text-sm font-semibold tracking-tight",
                step.state === "upcoming" ? "text-neutral-500" : "text-neutral-950",
              )}
            >
              {step.label}
            </span>
            {step.detail && (
              <span className="mt-0.5 block text-xs leading-relaxed text-neutral-500">
                {step.detail}
              </span>
            )}
          </span>
        </li>
      ))}
    </ol>
  );
}
