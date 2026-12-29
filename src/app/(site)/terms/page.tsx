import type { Metadata } from "next";

import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "The terms governing purchases and use of the Lily Waist Line store.",
};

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

export default function TermsPage() {
  return (
    <div className="mx-auto w-full max-w-3xl space-y-10">
      <div className="space-y-4">
        <p className="flex items-center gap-3 text-[0.7rem] font-bold uppercase tracking-[0.22em] text-rose-700">
          <span aria-hidden className="h-px w-8 bg-gold" />
          Help and policies
        </p>
        <h1 className="font-serif text-4xl leading-[1.08] tracking-tight text-neutral-950 sm:text-5xl">
          Terms of Service
        </h1>
        <Badge variant="cream" className="px-3 py-1.5">
          Last updated: December 2026
        </Badge>
      </div>

      <div className="space-y-9">
        <Section title="1. Orders &amp; payment">
          <p>
            Placing an order reserves your items for 24 hours while you complete payment. We
            accept Cash App (United States) and PayPal (outside the United States); payment
            instructions and the destination handle are shown after checkout. Upload your
            payment proof on the confirmation or orders page so we can verify and release your
            order for processing. Orders not paid within 24 hours are cancelled automatically.
          </p>
        </Section>

        <Section title="2. Pricing">
          <p>
            Prices are shown in USD and include a flat $10.00 shipping fee per order unless a
            promotion states otherwise. We may correct pricing errors (including after an order
            is placed) and will contact you if a charged amount differs from the listed price.
          </p>
        </Section>

        <Section title="3. Accounts">
          <p>
            Checkout requires an account with a verified email address. You&apos;re responsible
            for keeping your credentials secure and for activity under your account. Provide
            accurate shipping information. Orders ship to the address given at purchase.
          </p>
        </Section>

        <Section title="4. Shipping &amp; returns">
          <p>
            Shipping and returns are governed by our Shipping and Returns pages, which form
            part of these terms.
          </p>
        </Section>

        <Section title="5. Acceptable use">
          <p>
            Don&apos;t misuse the store (for example, fraudulent payment proofs, automated abuse
            of checkout or account systems, or reselling products obtained through the store in
            a way that misrepresents them as ours). We may cancel orders and restrict accounts
            that abuse the service.
          </p>
        </Section>

        <Section title="6. Product information">
          <p>
            We work to keep product descriptions, sizing, and imagery accurate. Waist trainers
            are shapewear garments, not medical devices; follow the care and fit guidance on
            each product page and discontinue use if you experience discomfort.
          </p>
        </Section>

        <Section title="7. Changes">
          <p>
            We may update these terms from time to time; the version posted here applies to
            orders placed after it takes effect. Questions? Email support@lilywaistline.com.
          </p>
        </Section>
      </div>
    </div>
  );
}
