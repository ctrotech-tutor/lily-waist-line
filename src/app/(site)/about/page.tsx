import type { Metadata } from "next";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { ROUTES } from "@/lib/config/routes";

export const metadata: Metadata = {
  title: "About",
  description:
    "Waist trainers made for real life: workouts, workdays, and everything in between, in sizes S to XL.",
};

export default function AboutPage() {
  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl tracking-tight text-neutral-950 sm:text-4xl">
        About Lily Waist Line
      </h1>
      <div className="space-y-4 leading-relaxed text-neutral-700">
        <p>
          Lily Waist Line started with a simple idea: shapewear should feel as good as it looks.
          We design our trainers for everyday routines, whether you are at the gym, at work, or
          out for the day. They give you structured support from the first wear, so you feel
          confident without having to think about what you are wearing.
        </p>
        <p>
          Every style uses breathable, durable fabric with boning that moves with your body instead
          of against it. Choose from three compression levels: Light for everyday wear, Medium
          for training days, and High for a firmer sculpt. Sizes run from S to XL.
        </p>
        <p>
          Shopping here is simple. Browse, pick your size and compression, check out, and follow
          your order from confirmation to delivery. Questions about sizing or an order? Email
          us and we will reply within one business day.
        </p>
      </div>
      <Link href={ROUTES.SHOP} className={buttonVariants()}>
        Shop waist trainers
      </Link>
    </div>
  );
}
