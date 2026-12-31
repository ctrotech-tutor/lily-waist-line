import type { Metadata } from "next";

import { FLAT_SHIPPING_AMOUNT } from "@/features/checkout/totals";
import { formatPrice } from "@/features/catalog/pricing";

export const metadata: Metadata = {
  title: "Shipping — Lily Waist Line",
  description: "Shipping rates, processing times, and tracking information for Lily Waist Line orders.",
};

export default function ShippingPage() {
  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl tracking-tight text-neutral-950 sm:text-4xl">Shipping</h1>
      <div className="space-y-4 leading-relaxed text-neutral-700">
        <h2 className="text-xl font-semibold text-neutral-950">Rates</h2>
        <p>
          We charge a flat {formatPrice(FLAT_SHIPPING_AMOUNT)} shipping fee on every order,
          charged once at checkout regardless of how many items you buy.
        </p>

        <h2 className="text-xl font-semibold text-neutral-950">Processing time</h2>
        <p>
          Orders are prepared once payment is verified. Because we accept manual payments
          (Cash App in the US and PayPal internationally), your order enters processing as soon
          as we confirm your payment proof — usually within one business day of upload. Once
          your parcel ships, we email you the carrier and tracking number and your orders page
          shows live progress.
        </p>

        <h2 className="text-xl font-semibold text-neutral-950">Delivery estimates</h2>
        <p>
          Delivery times depend on your carrier and destination and are shown with your
          tracking details after shipment. Please make sure your shipping address is complete
          and accurate at checkout — orders ship to the address snapshot provided at purchase.
        </p>

        <h2 className="text-xl font-semibold text-neutral-950">Payment window</h2>
        <p>
          To reserve your items, complete payment within 24 hours of placing your order and
          upload your payment proof on the confirmation or orders page. Unpaid orders past the
          window are cancelled automatically and the reserved stock is released.
        </p>
      </div>
    </div>
  );
}
