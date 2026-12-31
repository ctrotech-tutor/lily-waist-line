import { cn } from "@/lib/utils";

const PAYMENT_STYLES: Record<string, { label: string; className: string }> = {
  PENDING: { label: "Payment pending", className: "bg-amber-100 text-amber-900" },
  PAID: { label: "Paid", className: "bg-emerald-100 text-emerald-900" },
  REJECTED: { label: "Payment rejected", className: "bg-rose-700 text-white" },
};

const FULFILLMENT_STYLES: Record<string, { label: string; className: string }> = {
  PENDING: { label: "Not processed yet", className: "bg-neutral-100 text-neutral-700" },
  PROCESSING: { label: "Processing", className: "bg-sky-100 text-sky-900" },
  SHIPPED: { label: "Shipped", className: "bg-indigo-100 text-indigo-900" },
  DELIVERED: { label: "Delivered", className: "bg-emerald-100 text-emerald-900" },
  CANCELLED: { label: "Cancelled", className: "bg-neutral-800 text-white" },
};

export function PaymentStatusBadge({ status }: { status: string }) {
  const style = PAYMENT_STYLES[status] ?? PAYMENT_STYLES.PENDING;
  return (
    <span className={cn("inline-flex rounded-full px-2.5 py-1 text-xs font-semibold", style.className)}>
      {style.label}
    </span>
  );
}

export function FulfillmentStatusBadge({ status }: { status: string }) {
  const style = FULFILLMENT_STYLES[status] ?? FULFILLMENT_STYLES.PENDING;
  return (
    <span className={cn("inline-flex rounded-full px-2.5 py-1 text-xs font-semibold", style.className)}>
      {style.label}
    </span>
  );
}
