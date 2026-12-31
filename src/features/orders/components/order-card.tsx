import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { formatPrice } from "@/features/catalog/pricing";
import { cn } from "@/lib/utils";

import type { OrderSummary } from "../types";
import { FulfillmentStatusBadge, PaymentStatusBadge } from "./status-badges";

interface OrderCardProps {
  order: OrderSummary;
}

/** Customer order-list card (server component). */
export function OrderCard({ order }: OrderCardProps) {
  const firstItems = order.items.slice(0, 3);
  const extraCount = order.items.length - firstItems.length;

  return (
    <Link href={`/orders/${order.id}`} className="block">
      <Card className="transition-shadow hover:shadow-md">
        <CardContent className="space-y-3 pt-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-neutral-950">{order.orderNumber}</span>
            <span className="text-sm text-neutral-400">
              {new Date(order.createdAt).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
            </span>
            <span className="ml-auto flex items-center gap-1.5">
              <PaymentStatusBadge status={order.paymentStatus} />
              <FulfillmentStatusBadge status={order.fulfillmentStatus} />
              <ChevronRight className="size-4 text-neutral-300" aria-hidden />
            </span>
          </div>

          <ul className="space-y-1 text-sm text-neutral-600">
            {firstItems.map((item) => (
              <li key={item.id} className="flex justify-between gap-3">
                <span className="min-w-0 truncate">
                  <span className="font-medium text-neutral-900">{item.productName}</span>{" "}
                  · {item.size} · {item.compressionLevel}
                  {item.color ? ` · ${item.color}` : ""} × {item.quantity}
                </span>
                <span className="shrink-0">{formatPrice(item.unitPrice * item.quantity, order.currency)}</span>
              </li>
            ))}
            {extraCount > 0 && (
              <li className={cn("text-neutral-400")}>+ {extraCount} more {extraCount === 1 ? "item" : "items"}</li>
            )}
          </ul>

          <div className="flex items-center justify-between border-t border-neutral-100 pt-3 text-sm">
            <span className="text-neutral-500">
              {order.itemCount} {order.itemCount === 1 ? "item" : "items"}
            </span>
            <span className="font-semibold text-neutral-950">
              {formatPrice(order.total, order.currency)}
            </span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
