import { cn } from "@/lib/utils";

const PAYMENT_STYLES: Record<string, { label: string; className: string }> = {
  PENDING: { label: "Payment pending", className: "bg-amber-100 text-amber-950 ring-amber-300/70" },
  PAID: { label: "Paid", className: "bg-emerald-100 text-emerald-950 ring-emerald-300/70" },
  REJECTED: { label: "Payment rejected", className: "bg-rose-800 text-white ring-rose-900/40" },
};

const FULFILLMENT_STYLES: Record<string, { label: string; className: string }> = {
  PENDING: { label: "Not processed yet", className: "bg-cream text-neutral-800 ring-neutral-300/80" },
  PROCESSING: { label: "Processing", className: "bg-sky-100 text-sky-950 ring-sky-300/70" },
  SHIPPED: { label: "Shipped", className: "bg-violet-100 text-violet-950 ring-violet-300/70" },
  DELIVERED: { label: "Delivered", className: "bg-emerald-100 text-emerald-950 ring-emerald-300/70" },
  CANCELLED: { label: "Cancelled", className: "bg-neutral-900 text-white ring-neutral-950/40" },
};

export function PaymentStatusBadge({ status }: { status: string }) {
  const style = PAYMENT_STYLES[status] ?? PAYMENT_STYLES.PENDING;
  return (
    <span className={cn("inline-flex items-center rounded-full px-3 py-1 text-xs font-bold shadow-sm ring-1 ring-inset", style.className)}>
      {style.label}
    </span>
  );
}

export function FulfillmentStatusBadge({ status }: { status: string }) {
  const style = FULFILLMENT_STYLES[status] ?? FULFILLMENT_STYLES.PENDING;
  return (
    <span className={cn("inline-flex items-center rounded-full px-3 py-1 text-xs font-bold shadow-sm ring-1 ring-inset", style.className)}>
      {style.label}
    </span>
  );
}
