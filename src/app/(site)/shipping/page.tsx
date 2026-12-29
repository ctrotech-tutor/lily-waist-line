import type { Metadata } from "next";
import { Clock3, MailCheck, Truck } from "lucide-react";

import { FLAT_SHIPPING_AMOUNT } from "@/features/checkout/totals";
import { formatPrice } from "@/features/catalog/pricing";

export const metadata: Metadata = {
  title: "Shipping",
  description: "Shipping rates, processing times, and tracking information for Lily Waist Line orders.",
};

const HIGHLIGHTS = [
  {
    icon: Truck,
    value: null,
    label: "Flat shipping, every order",
    text: "Charged once at checkout, however many items you buy.",
  },
  {
    icon: Clock3,
    value: "24 hours",
    label: "To complete payment",
    text: "Your items stay reserved while you pay and upload proof.",
  },
  {
    icon: MailCheck,
    value: "Tracked",
    label: "By email, every step",
    text: "Carrier and tracking details land in your inbox at shipment.",
  },
] as const;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="flex items-center gap-3 font-serif text-2xl tracking-tight text-neutral-950">
        <span aria-hidden className="h-px w-6 bg-gold" />
        {title}
      </h2>
      <div className="leading-[1.85] text-neutral-700">{children}</div>
    </section>
  );
}

export default function ShippingPage() {
  return (
    <div className="mx-auto w-full max-w-3xl space-y-10">
      <div className="space-y-4">
        <p className="flex items-center gap-3 text-[0.7rem] font-bold uppercase tracking-[0.22em] text-rose-700">
          <span aria-hidden className="h-px w-8 bg-gold" />
          Help and policies
        </p>
        <h1 className="font-serif text-4xl leading-[1.08] tracking-tight text-neutral-950 sm:text-5xl">
          Shipping
        </h1>
        <p className="leading-relaxed text-neutral-600">
          Simple flat shipping, honest processing times, and tracking at every step from our
          door to yours.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {HIGHLIGHTS.map((item) => (
          <div
            key={item.label}
            className="rounded-[1.5rem] border border-neutral-200/80 bg-white p-6 shadow-card"
          >
            <span className="flex size-11 items-center justify-center rounded-full bg-rose-100 text-rose-800">
              <item.icon className="size-5" aria-hidden />
            </span>
            <p className="mt-3.5 font-serif text-xl tracking-tight text-neutral-950">
              {item.value ?? formatPrice(FLAT_SHIPPING_AMOUNT)}
            </p>
            <p className="text-sm font-semibold text-neutral-800">{item.label}</p>
            <p className="mt-1 text-sm leading-relaxed text-neutral-500">{item.text}</p>
          </div>
        ))}
      </div>

      <div className="space-y-9">
        <Section title="Rates">
          <p>
            We charge a flat {formatPrice(FLAT_SHIPPING_AMOUNT)} shipping fee on every order,
            charged once at checkout regardless of how many items you buy.
          </p>
        </Section>

        <Section title="Processing time">
          <p>
            Orders are prepared once payment is verified. Because we accept manual payments
            (Cash App in the US and PayPal internationally), your order enters processing as
            soon as we confirm your payment proof, usually within one business day of upload.
            Once your parcel ships, we email you the carrier and tracking number and your
            orders page shows live progress.
          </p>
        </Section>

        <Section title="Delivery estimates">
          <p>
            Delivery times depend on your carrier and destination and are shown with your
            tracking details after shipment. Please make sure your shipping address is
            complete and accurate at checkout. Orders ship to the address you gave us at
            purchase.
          </p>
        </Section>

        <Section title="Payment window">
          <p>
            To reserve your items, complete payment within 24 hours of placing your order and
            upload your payment proof on the confirmation or orders page. Unpaid orders past
            the window are cancelled automatically and the reserved stock is released.
          </p>
        </Section>
      </div>
    </div>
  );
}
