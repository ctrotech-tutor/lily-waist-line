import type { Metadata } from "next";
import { CalendarHeart, Check, PackageCheck, Tags } from "lucide-react";

export const metadata: Metadata = {
  title: "Returns",
  description: "Return and exchange policy for Lily Waist Line waist trainers and sculptwear.",
};

const HIGHLIGHTS = [
  { icon: CalendarHeart, value: "30 days", label: "From delivery", text: "Plenty of time to live with your fit first." },
  { icon: Tags, value: "Tags on", label: "Unworn and unwashed", text: "Items return in their original, try on only state." },
  { icon: PackageCheck, value: "One email", label: "To start your return", text: "Your order number is all we need to reply with steps." },
] as const;

const CONDITIONS = [
  "Items must be unworn, unwashed, and have tags attached.",
  "For hygiene reasons, opened items that show signs of wear can't be accepted.",
  "Please include your order number (LWL-…) with every return.",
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

export default function ReturnsPage() {
  return (
    <div className="mx-auto w-full max-w-3xl space-y-10">
      <div className="space-y-4">
        <p className="flex items-center gap-3 text-[0.7rem] font-bold uppercase tracking-[0.22em] text-rose-700">
          <span aria-hidden className="h-px w-8 bg-gold" />
          Help and policies
        </p>
        <h1 className="font-serif text-4xl leading-[1.08] tracking-tight text-neutral-950 sm:text-5xl">
          Returns &amp; exchanges
        </h1>
        <p className="leading-relaxed text-neutral-600">
          We want you to love the fit. If your item isn&apos;t right, you can return or exchange
          it within <strong className="text-neutral-900">30 days of delivery</strong>.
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
            <p className="mt-3.5 font-serif text-xl tracking-tight text-neutral-950">{item.value}</p>
            <p className="text-sm font-semibold text-neutral-800">{item.label}</p>
            <p className="mt-1 text-sm leading-relaxed text-neutral-500">{item.text}</p>
          </div>
        ))}
      </div>

      <div className="space-y-9">
        <Section title="Conditions">
          <ul className="space-y-3">
            {CONDITIONS.map((condition) => (
              <li key={condition} className="flex gap-3">
                <span className="mt-1 flex size-5 shrink-0 items-center justify-center rounded-full bg-gold-soft/70 text-neutral-900">
                  <Check className="size-3" aria-hidden />
                </span>
                {condition}
              </li>
            ))}
          </ul>
        </Section>

        <Section title="How to start a return">
          <p>
            Email{" "}
            <a
              href="mailto:support@lilywaistline.com"
              className="font-semibold text-rose-800 underline-offset-4 hover:underline"
            >
              support@lilywaistline.com
            </a>{" "}
            within 30 days of delivery with your order number and the item(s) you&apos;d like to
            return or exchange. We&apos;ll reply with return instructions.
          </p>
        </Section>

        <Section title="Refunds">
          <p>
            Once your return arrives and passes inspection, we&apos;ll arrange your refund to
            your original payment method. Shipping fees are non-refundable, and return shipping
            costs are the customer&apos;s responsibility unless the item arrived damaged or
            incorrect.
          </p>
        </Section>

        <Section title="Wrong or damaged items">
          <p>
            If something arrives damaged, or it isn&apos;t what you ordered, contact us right
            away. We&apos;ll replace it or refund you, shipping included.
          </p>
        </Section>
      </div>
    </div>
  );
}
