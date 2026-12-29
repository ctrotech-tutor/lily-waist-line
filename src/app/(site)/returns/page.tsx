import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Returns — Lily Waist Line",
  description: "Return and exchange policy for Lily Waist Line waist trainers and sculptwear.",
};

export default function ReturnsPage() {
  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl tracking-tight text-neutral-950 sm:text-4xl">Returns &amp; exchanges</h1>
      <div className="space-y-4 leading-relaxed text-neutral-700">
        <p>
          We want you to love the fit. If your item isn&apos;t right, you can return or exchange
          it within <strong>30 days of delivery</strong>.
        </p>

        <h2 className="text-xl font-semibold text-neutral-950">Conditions</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>Items must be unworn, unwashed, and have tags attached.</li>
          <li>For hygiene reasons, opened items that show signs of wear can&apos;t be accepted.</li>
          <li>Please include your order number (LWL-…) with every return.</li>
        </ul>

        <h2 className="text-xl font-semibold text-neutral-950">How to start a return</h2>
        <p>
          Email{" "}
          <a
            href="mailto:support@lilywaistline.com"
            className="font-medium text-rose-700 underline-offset-4 hover:underline"
          >
            support@lilywaistline.com
          </a>{" "}
          within 30 days of delivery with your order number and the item(s) you&apos;d like to
          return or exchange. We&apos;ll reply with return instructions.
        </p>

        <h2 className="text-xl font-semibold text-neutral-950">Refunds</h2>
        <p>
          Once your return arrives and passes inspection, we&apos;ll arrange your refund to your
          original payment method. Shipping fees are non-refundable, and return shipping costs
          are the customer&apos;s responsibility unless the item arrived damaged or incorrect.
        </p>

        <h2 className="text-xl font-semibold text-neutral-950">Wrong or damaged items</h2>
        <p>
          If something arrives damaged or isn&apos;t what you ordered, contact us right away —
          we&apos;ll make it right with a replacement or refund, including shipping.
        </p>
      </div>
    </div>
  );
}
