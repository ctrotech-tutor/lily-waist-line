import type { Metadata } from "next";
import Link from "next/link";

import { ROUTES } from "@/lib/config/routes";

export const metadata: Metadata = {
  title: "FAQ",
  description:
    "Answers about sizing, manual Cash App and PayPal payments, payment proof uploads, shipping, returns, and care.",
};

const FAQS: Array<{ q: string; a: React.ReactNode }> = [
  {
    q: "How do payments work on this store?",
    a: (
      <>
        We accept manual payments by Cash App (United States) and PayPal (outside the United
        States). Your order reserves your items for 24 hours. Right after checkout we show you
        the exact amount and the payment destination, and you pay there from your own Cash App
        or PayPal account. Then you upload your payment screenshot on your order page so our
        team can verify it. We confirm most payments within one business day, and your order
        moves into processing as soon as it is verified. You can follow every step on your
        orders page.
      </>
    ),
  },
  {
    q: "What should my payment proof screenshot show?",
    a: (
      <>
        A clear screenshot of the completed payment showing the amount, the recipient, and the
        transaction or receipt number if your app shows one. Make sure the amount matches your
        order total exactly. If we cannot verify a screenshot, we will email you and tell you
        what is missing.
      </>
    ),
  },
  {
    q: "What happens if I miss the 24-hour payment window?",
    a: (
      <>
        Unpaid orders are cancelled automatically after 24 hours and the reserved stock goes
        back on sale. You can simply place a new order when you are ready. If you paid but
        forgot to upload the proof, upload it as soon as you can and email us your order
        number (it starts with LWL-).
      </>
    ),
  },
  {
    q: "How do I choose my size?",
    a: (
      <>
        Measure your natural waist and match it to our{" "}
        <Link
          href={ROUTES.SIZE_GUIDE}
          className="font-medium text-rose-700 underline-offset-4 hover:underline"
        >
          size guide
        </Link>
        . For Light and Medium compression your usual clothing size is a good starting point.
        For High compression, size up if you are between sizes. Still unsure? Email us your
        measurement and we will help you pick.
      </>
    ),
  },
  {
    q: "Which compression level should I pick?",
    a: (
      <>
        Light is gentle everyday shaping and the easiest start. Medium is firm support for
        training days and more visible smoothing. High is the maximum sculpt with the snuggest
        fit. The product page and size guide describe how each level feels.
      </>
    ),
  },
  {
    q: "How long does shipping take?",
    a: (
      <>
        Shipping is a flat $10.00 on every order, with tracking by email. Orders enter
        processing once payment is verified, usually within one business day of your proof
        upload. Delivery times then depend on your carrier and destination. Full details are
        on our{" "}
        <Link
          href={ROUTES.SHIPPING}
          className="font-medium text-rose-700 underline-offset-4 hover:underline"
        >
          shipping page
        </Link>
        .
      </>
    ),
  },
  {
    q: "What is your return policy?",
    a: (
      <>
        You can return or exchange unworn, unwashed items with tags attached within 30 days of
        delivery. Email us your order number and we will reply with return instructions.
        Shipping fees are not refundable, and return shipping is the customer&apos;s
        responsibility unless the item arrived damaged or incorrect. See our{" "}
        <Link
          href={ROUTES.RETURNS}
          className="font-medium text-rose-700 underline-offset-4 hover:underline"
        >
          returns page
        </Link>{" "}
        for the full policy.
      </>
    ),
  },
  {
    q: "Can I change or cancel my order after placing it?",
    a: (
      <>
        Before you pay, you can simply let the reservation expire or email us and we will
        cancel it for you. After payment is verified, your order moves quickly into
        processing, so email us right away if something needs fixing and we will do our best
        to catch it in time.
      </>
    ),
  },
  {
    q: "How do I track my order?",
    a: (
      <>
        Sign in and open your orders page. You will see payment and shipping status there, and
        we also email you at every step: payment received, processing, shipped (with tracking
        details when available), and delivered. If the tracking has not moved for a few days,
        email us your order number.
      </>
    ),
  },
  {
    q: "How do I care for my waist trainer?",
    a: (
      <>
        Hand wash in cold water with mild soap and air dry flat or hanging. Do not wring,
        bleach, or tumble dry. Many customers wear a thin cotton layer underneath on hot days,
        which protects both the fabric and your skin.
      </>
    ),
  },
  {
    q: "Why do I need an account to check out?",
    a: (
      <>
        Your account is how you upload payment proof, track your order, manage addresses, and
        reorder. It also protects your orders and payment screenshots, which only our team can
        view. Creating an account takes about a minute, and you can continue with Google if
        you prefer not to pick a password.
      </>
    ),
  },
  {
    q: "How do I reach support?",
    a: (
      <>
        Email support@lilywaistline.com any time. We reply within one business day. Please
        include your order number for order questions, and your waist measurement plus your
        usual size for sizing questions, so we can help in one reply instead of three.
      </>
    ),
  },
];

export default function FaqPage() {
  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <h1 className="font-serif text-3xl tracking-tight text-neutral-950 sm:text-4xl">
          Frequently asked questions
        </h1>
        <p className="leading-relaxed text-neutral-700">
          The honest answers to the questions we hear most, especially sizing and how manual
          payments work here. Anything else, email support@lilywaistline.com and we will reply
          within one business day.
        </p>
      </div>

      <div className="space-y-3">
        {FAQS.map((item) => (
          <details
            key={item.q}
            className="group rounded-2xl border border-neutral-200 bg-white px-5 py-4 shadow-sm open:pb-5"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium text-neutral-950 [&::-webkit-details-marker]:hidden">
              {item.q}
              <span
                aria-hidden
                className="flex size-6 shrink-0 items-center justify-center rounded-full bg-rose-50 text-rose-700 transition-transform group-open:rotate-45"
              >
                +
              </span>
            </summary>
            <div className="mt-3 text-sm leading-relaxed text-neutral-600">{item.a}</div>
          </details>
        ))}
      </div>
    </div>
  );
}
