import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Leaf, Ruler, Waves } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { ROUTES } from "@/lib/config/routes";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "About",
  description:
    "Waist trainers made for real life: workouts, workdays, and everything in between, in sizes S to XL.",
};

const VALUES = [
  {
    icon: Leaf,
    title: "Breathable by design",
    text: "Latex free compression fabrics that feel light against skin, even on long days.",
  },
  {
    icon: Waves,
    title: "Support that moves",
    text: "Boning structured to support your core while moving with you, never against you.",
  },
  {
    icon: Ruler,
    title: "Sized for real bodies",
    text: "Sizes S to XL across three compression levels, matched by your natural waist.",
  },
] as const;

export default function AboutPage() {
  return (
    <div className="space-y-14">
      <section className="grid items-center gap-8 lg:grid-cols-2 lg:gap-12">
        <div className="space-y-5">
          <p className="flex items-center gap-3 text-[0.7rem] font-bold uppercase tracking-[0.22em] text-rose-700">
            <span aria-hidden className="h-px w-8 bg-gold" />
            Our story
          </p>
          <h1 className="font-serif text-4xl leading-[1.08] tracking-tight text-neutral-950 sm:text-5xl">
            About <em className="italic text-rose-800">Lily</em> Waist Line
          </h1>
          <p className="text-lg leading-relaxed text-neutral-600">
            Shapewear should feel as good as it looks. That simple idea is where we started,
            and it still guides every trainer we make.
          </p>
          <Link href={ROUTES.SHOP} className={buttonVariants({ size: "lg" })}>
            Shop waist trainers <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
        <div className="overflow-hidden rounded-[2rem] shadow-lift">
          <Image
            src="/images/brand/about-atelier.jpg"
            alt="Folded waist trainers in nude, rose, and black fabrics with thread and swatches in a bright atelier"
            width={1500}
            height={1000}
            priority
            sizes="(max-width: 1024px) calc(100vw - 40px), 50vw"
            className="aspect-[4/3] w-full object-cover lg:aspect-[16/11]"
          />
        </div>
      </section>

      <div className="mx-auto max-w-3xl space-y-5 leading-[1.85] text-neutral-700">
        <p>
          Lily Waist Line started with a simple idea: shapewear should feel as good as it
          looks. We design our trainers for everyday routines, whether you are at the gym, at
          work, or out for the day. They give you structured support from the first wear, so
          you feel confident without having to think about what you are wearing.
        </p>
        <p>
          Every style uses breathable, durable fabric with boning that moves with your body
          instead of against it. Choose from three compression levels: Light for everyday
          wear, Medium for training days, and High for a firmer sculpt. Sizes run from S to
          XL.
        </p>
        <p>
          Shopping here is simple. Browse, pick your size and compression, check out, and
          follow your order from confirmation to delivery. Questions about sizing or an order?
          Email us and we will reply within one business day.
        </p>
      </div>

      <section className="grid gap-5 sm:grid-cols-3">
        {VALUES.map((value) => (
          <div
            key={value.title}
            className="rounded-[1.75rem] border border-neutral-200/80 bg-white p-7 shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-lift"
          >
            <span className="flex size-12 items-center justify-center rounded-full bg-rose-100 text-rose-800">
              <value.icon className="size-5" aria-hidden />
            </span>
            <h2 className="mt-4 font-serif text-xl tracking-tight text-neutral-950">
              {value.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-neutral-600">{value.text}</p>
          </div>
        ))}
      </section>

      <div className="brand-sheen flex flex-col items-start justify-between gap-5 rounded-[2rem] bg-rose-950 px-7 py-9 text-white shadow-lift sm:flex-row sm:items-center sm:px-10">
        <div className="space-y-1.5">
          <h2 className="font-serif text-2xl tracking-tight sm:text-3xl">
            Find the one that feels like <em className="italic text-gold-soft">you</em>
          </h2>
          <p className="max-w-md text-sm leading-relaxed text-rose-100/80">
            Take the 30 second fit finder, or measure once with the size guide.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2.5">
          <Link href={ROUTES.FIT_FINDER} className={cn(buttonVariants({ size: "lg" }), "bg-gold-soft text-neutral-950 hover:bg-gold-soft/85")}>
            Try the fit finder
          </Link>
          <Link href={ROUTES.SHOP} className={cn(buttonVariants({ size: "lg", variant: "outline" }), "border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white")}>
            Shop trainers
          </Link>
        </div>
      </div>
    </div>
  );
}
