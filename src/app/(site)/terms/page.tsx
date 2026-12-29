import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service — Lily Waist Line",
  description: "The terms governing purchases and use of the Lily Waist Line store.",
};

export default function TermsPage() {
  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl tracking-tight text-neutral-950 sm:text-4xl">Terms of Service</h1>
      <div className="space-y-4 leading-relaxed text-neutral-700">
        <p>Last updated: December 2026</p>

        <h2 className="text-xl font-semibold text-neutral-950">1. Orders &amp; payment</h2>
        <p>
          Placing an order reserves your items for 24 hours while you complete payment. We accept
          Cash App (United States) and PayPal (outside the United States); payment instructions
          and the destination handle are shown after checkout. Upload your payment proof on the
          confirmation or orders page so we can verify and release your order for processing.
          Orders not paid within 24 hours are cancelled automatically.
        </p>

        <h2 className="text-xl font-semibold text-neutral-950">2. Pricing</h2>
        <p>
          Prices are shown in USD and include a flat $10.00 shipping fee per order unless a
          promotion states otherwise. We may correct pricing errors (including after an order is
          placed) and will contact you if a charged amount differs from the listed price.
        </p>

        <h2 className="text-xl font-semibold text-neutral-950">3. Accounts</h2>
        <p>
          Checkout requires an account with a verified email address. You&apos;re responsible for
          keeping your credentials secure and for activity under your account. Provide accurate
          shipping information — orders ship to the address provided at purchase.
        </p>

        <h2 className="text-xl font-semibold text-neutral-950">4. Shipping &amp; returns</h2>
        <p>
          Shipping and returns are governed by our Shipping and Returns pages, which form part of
          these terms.
        </p>

        <h2 className="text-xl font-semibold text-neutral-950">5. Acceptable use</h2>
        <p>
          Don&apos;t misuse the store (for example, fraudulent payment proofs, automated abuse of
          checkout or account systems, or reselling products obtained through the store in a way
          that misrepresents them as ours). We may cancel orders and restrict accounts that abuse
          the service.
        </p>

        <h2 className="text-xl font-semibold text-neutral-950">6. Product information</h2>
        <p>
          We work to keep product descriptions, sizing, and imagery accurate. Waist trainers are
          shapewear garments, not medical devices; follow the care and fit guidance on each
          product page and discontinue use if you experience discomfort.
        </p>

        <h2 className="text-xl font-semibold text-neutral-950">7. Changes</h2>
        <p>
          We may update these terms from time to time; the version posted here applies to orders
          placed after it takes effect. Questions? Email support@lilywaistline.com.
        </p>
      </div>
    </div>
  );
}
