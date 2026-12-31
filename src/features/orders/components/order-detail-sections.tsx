import { formatPrice } from "@/features/catalog/pricing";

import type { OrderDetail } from "../types";

function formatDateLong(value: string): string {
  return new Date(value).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/** Line items with unit prices and per-line discounts (server component). */
export function OrderItemsList({ order }: { order: OrderDetail }) {
  return (
    <ul className="divide-y divide-rose-100/70">
      {order.items.map((item) => {
        const lineTotal = item.unitPrice * item.quantity - item.discountAmount;
        return (
          <li key={item.id} className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0">
            <span className="min-w-0">
              <span className="block text-[1.05rem] font-semibold tracking-tight text-neutral-950">
                {item.productName} × {item.quantity}
              </span>
              <span className="mt-0.5 block text-sm text-neutral-600">
                {item.size} · {item.compressionLevel}
                {item.color ? ` · ${item.color}` : ""} · SKU {item.sku}
              </span>
              <span className="mt-1 block text-xs text-neutral-500">
                {formatPrice(item.unitPrice, order.currency)} each
                {item.discountAmount > 0
                  ? ` · −${formatPrice(item.discountAmount, order.currency)} line discount`
                  : ""}
              </span>
            </span>
            <span className="shrink-0 font-serif text-lg font-semibold text-rose-950">
              {formatPrice(lineTotal, order.currency)}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** Order totals block (server component). */
export function OrderTotals({ order }: { order: OrderDetail }) {
  const rows: Array<{ label: string; value: number; strong?: boolean }> = [
    { label: "Subtotal", value: order.subtotal },
  ];
  if (order.discountAmount > 0) {
    rows.push({
      label: `Discount${order.couponCode ? ` (${order.couponCode})` : ""}`,
      value: -order.discountAmount,
    });
  }
  if (order.bundleDiscountAmount > 0) {
    rows.push({ label: "Bundle savings", value: -order.bundleDiscountAmount });
  }
  if (order.loyaltyDiscountAmount > 0) {
    rows.push({
      label:
        order.loyaltyPointsRedeemed > 0
          ? `Loyalty points (${order.loyaltyPointsRedeemed.toLocaleString()} pts)`
          : "Loyalty points",
      value: -order.loyaltyDiscountAmount,
    });
  }
  rows.push({ label: "Shipping", value: order.shippingFee });
  if (order.taxAmount > 0) rows.push({ label: "Tax", value: order.taxAmount });
  rows.push({ label: "Total", value: order.total, strong: true });

  return (
    <dl className="space-y-1.5 text-sm">
      {rows.map((row) => (
        <div
          key={row.label}
          className={
            row.strong
              ? "flex justify-between border-t border-rose-700 pt-3 text-lg font-semibold text-rose-950"
              : "flex justify-between text-neutral-600"
          }
        >
          <dt>{row.label}</dt>
          <dd>{formatPrice(row.value, order.currency)}</dd>
        </div>
      ))}
      <p className="mt-3 inline-block rounded-full bg-blush/70 px-3.5 py-1.5 text-xs font-medium text-rose-950">
        Paid via {order.paymentMethod === "PAYPAL" ? "PayPal" : "Cash App"}
        {order.paymentRecipient ? ` to ${order.paymentRecipient}` : ""}
      </p>
    </dl>
  );
}

/** Shipping address snapshot (server component). */
export function ShippingAddressCard({ order }: { order: OrderDetail }) {
  const s = order.shipping;
  return (
    <address className="text-sm not-italic leading-relaxed text-neutral-700">
      <span className="block font-serif text-lg font-semibold tracking-tight text-neutral-950">
        {s.firstName} {s.lastName}
        {s.company ? `, ${s.company}` : ""}
      </span>
      <span className="block">{s.addressLine1}</span>
      {s.addressLine2 && <span className="block">{s.addressLine2}</span>}
      <span className="block">
        {s.city}, {s.state} {s.postalCode}
      </span>
      <span className="block">{s.country}</span>
      {s.phone && <span className="mt-1 block text-neutral-500">Phone: {s.phone}</span>}
    </address>
  );
}

export function OrderPlacedLine({ order }: { order: OrderDetail }) {
  return (
    <p className="text-sm text-neutral-600">
      Placed {formatDateLong(order.createdAt)}
      {order.paidAt ? ` · Paid ${formatDateLong(order.paidAt)}` : ""}
      {order.fulfilledAt ? ` · Fulfilled ${formatDateLong(order.fulfilledAt)}` : ""}
    </p>
  );
}
