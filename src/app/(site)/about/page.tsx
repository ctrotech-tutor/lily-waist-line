import type { Metadata } from "next";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { ROUTES } from "@/lib/config/routes";

export const metadata: Metadata = {
  title: "About — Lily Waist Line",
  description:
    "Lily Waist Line crafts premium waist trainers and sculptwear for women who embrace discipline, confidence, and transformation.",
};

export default function AboutPage() {
  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl tracking-tight text-neutral-950 sm:text-4xl">
        About Lily Waist Line
      </h1>
      <div className="space-y-4 leading-relaxed text-neutral-700">
        <p>
          Lily Waist Line was founded on a simple belief: beautiful sculptwear should feel as
          good as it looks. Our waist trainers are designed for real routines — workouts,
          workdays, and everything in between — with structured support that helps you feel
          confident and put-together from the first wear.
        </p>
        <p>
          Every style is made with breathable, durable fabrics and reinforced boning that
          moves with your body. We offer three compression levels — Light for everyday wear,
          Medium for training days, and High for maximum sculpting — across sizes S to XL, so
          you can build a routine that fits your goals.
        </p>
        <p>
          We keep our store intentionally simple: browse, choose your size and compression,
          check out securely, and track your order from our confirmation to your doorstep.
          Questions about sizing or an order? Our support team replies within one business day.
        </p>
      </div>
      <Link href={ROUTES.SHOP} className={buttonVariants()}>
        Shop the collection
      </Link>
    </div>
  );
}
