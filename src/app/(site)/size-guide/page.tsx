import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, Ruler, Sparkles } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { ROUTES } from "@/lib/config/routes";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Size Guide",
  description:
    "How to measure for a waist trainer, true size charts for S to XL, and which compression level fits your goal.",
};

const SIZE_ROWS = [
  { size: "S", dress: "4 to 6", waistIn: "26 to 28", waistCm: "66 to 71" },
  { size: "M", dress: "8 to 10", waistIn: "29 to 31", waistCm: "74 to 79" },
  { size: "L", dress: "12 to 14", waistIn: "32 to 34", waistCm: "81 to 86" },
  { size: "XL", dress: "16 to 18", waistIn: "35 to 38", waistCm: "89 to 97" },
] as const;

const COMPRESSIONS = [
  {
    name: "Light",
    tagline: "Gentle everyday shaping",
    firmness: 1,
    text: "The softest level. Light feels like light structure rather than a squeeze, so it is easy to wear for long stretches at work, running errands, or easing into shapewear. Choose Light if you are new to waist trainers or want comfort first.",
  },
  {
    name: "Medium",
    tagline: "Firm support for training days",
    firmness: 2,
    text: "Our all-rounder. Medium gives a noticeably firmer hold and more visible smoothing under fitted clothes. Choose Medium if you have worn shapewear before, or for workouts and longer active days.",
  },
  {
    name: "High",
    tagline: "Maximum sculpt",
    firmness: 3,
    text: "The firmest level, with the strongest smoothing effect through the waist and midsection. High is a statement fit: expect a snug embrace from the first wear. Choose High for maximum sculpting, and size up if you are between sizes.",
  },
] as const;

const MEASURE_STEPS = [
  {
    step: "01",
    title: "Find your natural waist",
    text: "Stand tall and relaxed. Find your natural waist, which is the narrowest part of your torso, just above your belly button.",
  },
  {
    step: "02",
    title: "Wrap the tape snugly",
    text: "Wrap a soft tape measure snugly around your waist. It should sit flat against your skin without pulling tight or measuring over thick clothing.",
  },
  {
    step: "03",
    title: "Read at a normal breath",
    text: "Read the tape at the end of a normal breath. Write the number down, then match it to the chart below.",
  },
] as const;

const CARE_NOTES = [
  "Start with shorter sessions (a few hours) and build up as you get used to the feel.",
  "Many customers wear a thin cotton layer underneath to protect the fabric and the skin on hot days.",
  "Hand wash in cold water with mild soap, then air dry. Do not wring, bleach, or put your trainer in the dryer.",
  "Stop wearing it and talk to us if anything feels painful rather than snug. Waist trainers are shapewear garments, not medical devices. If you are recovering from surgery or childbirth, check in with your healthcare provider before wearing one.",
] as const;

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex items-center gap-3 text-[0.7rem] font-bold uppercase tracking-[0.22em] text-rose-700">
      <span aria-hidden className="h-px w-8 bg-gold" />
      {children}
    </p>
  );
}

export default function SizeGuidePage() {
  return (
    <div className="space-y-14">
      <section className="grid items-center gap-8 lg:grid-cols-2 lg:gap-12">
        <div className="space-y-5">
          <Eyebrow>Size guide</Eyebrow>
          <h1 className="font-serif text-4xl leading-[1.08] tracking-tight text-neutral-950 sm:text-5xl">
            Measure once, <em className="italic text-rose-800">fit beautifully</em>
          </h1>
          <p className="leading-relaxed text-neutral-600">
            Waist trainers are sized by your natural waist measurement, not by bra size or jean
            size. Measure once, find your row, and the fit should take care of itself. If you
            are between sizes or unsure, email us before ordering and we will talk it through
            with you.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <Link href={ROUTES.SHOP} className={buttonVariants({ size: "lg" })}>
              Shop waist trainers <ArrowRight className="size-4" aria-hidden />
            </Link>
            <Link href={ROUTES.FIT_FINDER} className={buttonVariants({ size: "lg", variant: "outline" })}>
              <Sparkles className="size-4" aria-hidden /> Try the fit finder
            </Link>
          </div>
        </div>
        <div className="overflow-hidden rounded-[2rem] shadow-lift">
          <Image
            src="/images/brand/size-guide.jpg"
            alt="A black waist trainer with a measuring tape and blush silk ribbon on cream marble"
            width={1200}
            height={1200}
            priority
            sizes="(max-width: 1024px) calc(100vw - 40px), 50vw"
            className="aspect-[4/3] w-full object-cover lg:aspect-[5/4]"
          />
        </div>
      </section>

      <section className="space-y-6">
        <div className="space-y-3">
          <Eyebrow>How to measure</Eyebrow>
          <h2 className="font-serif text-3xl tracking-tight text-neutral-950">
            Three gentle steps
          </h2>
        </div>
        <ol className="grid gap-5 sm:grid-cols-3">
          {MEASURE_STEPS.map((item) => (
            <li
              key={item.step}
              className="rounded-[1.5rem] border border-neutral-200/80 bg-white p-6 shadow-card"
            >
              <span className="font-serif text-3xl italic text-gold">{item.step}</span>
              <h3 className="mt-3 font-serif text-xl tracking-tight text-neutral-950">
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-neutral-600">{item.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="space-y-6">
        <div className="space-y-3">
          <Eyebrow>Waist trainer sizes</Eyebrow>
          <h2 className="font-serif text-3xl tracking-tight text-neutral-950">
            Find your row
          </h2>
        </div>
        <div className="overflow-hidden rounded-[1.5rem] border border-neutral-200/80 bg-white shadow-card">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead>
                <tr className="bg-rose-950 text-rose-50">
                  <th scope="col" className="px-5 py-4 font-semibold">Size</th>
                  <th scope="col" className="px-5 py-4 font-semibold">US dress size</th>
                  <th scope="col" className="px-5 py-4 font-semibold">Waist (inches)</th>
                  <th scope="col" className="px-5 py-4 font-semibold">Waist (cm)</th>
                </tr>
              </thead>
              <tbody>
                {SIZE_ROWS.map((row) => (
                  <tr
                    key={row.size}
                    className="border-t border-neutral-100 transition-colors first:border-0 hover:bg-rose-50/60"
                  >
                    <td className="px-5 py-4 font-serif text-xl font-semibold text-rose-900">
                      {row.size}
                    </td>
                    <td className="px-5 py-4 text-neutral-700">{row.dress}</td>
                    <td className="px-5 py-4 font-medium text-neutral-800">{row.waistIn}</td>
                    <td className="px-5 py-4 text-neutral-700">{row.waistCm}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="flex gap-4 rounded-[1.5rem] border border-rose-100 bg-blush/50 p-6">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white text-rose-800 shadow-card">
            <Ruler className="size-5" aria-hidden />
          </span>
          <p className="text-sm leading-relaxed text-neutral-700">
            <span className="font-bold text-rose-950">Right on a boundary?</span> For Light and
            Medium compression, your usual clothing size is a good starting point. For High
            compression, size up. A trainer should feel snug and supportive, never painful, and
            never hard to breathe in.
          </p>
        </div>
      </section>

      <section className="space-y-6">
        <div className="space-y-3">
          <Eyebrow>Choosing your compression</Eyebrow>
          <h2 className="font-serif text-3xl tracking-tight text-neutral-950">
            How firm feels <em className="italic text-rose-800">right for you</em>
          </h2>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {COMPRESSIONS.map((level) => (
            <div
              key={level.name}
              className="flex rounded-[1.75rem] border border-neutral-200/80 bg-white p-7 shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-lift"
            >
              <div className="flex flex-1 flex-col">
                <h3 className="font-serif text-2xl tracking-tight text-neutral-950">
                  {level.name}
                </h3>
                <p className="mt-1 text-sm font-bold text-rose-800">{level.tagline}</p>
                <div className="mt-4 flex items-center gap-1.5" aria-label={`Firmness ${level.firmness} of 3`}>
                  {[1, 2, 3].map((dot) => (
                    <span
                      key={dot}
                      aria-hidden
                      className={cn(
                        "size-2.5 rounded-full",
                        dot <= level.firmness ? "bg-rose-700" : "bg-rose-100",
                      )}
                    />
                  ))}
                  <span className="ml-2 text-xs font-semibold uppercase tracking-widest text-neutral-500">
                    Firmness
                  </span>
                </div>
                <p className="mt-4 text-sm leading-relaxed text-neutral-600">{level.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-8 rounded-[2rem] border border-rose-100 bg-gradient-to-br from-white to-blush/40 p-7 shadow-soft sm:p-10 lg:grid-cols-[1.5fr_1fr] lg:gap-12">
        <div className="space-y-5">
          <div className="space-y-3">
            <Eyebrow>Wearing and care notes</Eyebrow>
            <h2 className="font-serif text-3xl tracking-tight text-neutral-950">
              Loved well, worn longer
            </h2>
          </div>
          <ul className="space-y-3.5">
            {CARE_NOTES.map((note) => (
              <li key={note} className="flex gap-3 text-sm leading-relaxed text-neutral-700">
                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-gold-soft/70 text-neutral-900">
                  <Check className="size-3" aria-hidden />
                </span>
                {note}
              </li>
            ))}
          </ul>
          <p className="leading-relaxed text-neutral-700">
            Still deciding between two sizes?{" "}
            <Link href={ROUTES.CONTACT} className="font-semibold text-rose-800 underline-offset-4 hover:underline">
              Email us
            </Link>{" "}
            with your waist measurement, your usual size, and the compression you are eyeing.
            We reply within one business day.
          </p>
        </div>
        <div className="overflow-hidden rounded-[1.5rem] shadow-card">
          <Image
            src="/images/brand/detail-fabric.jpg"
            alt="Close up of soft blush waist trainer fabric and stitching"
            width={900}
            height={1100}
            sizes="(max-width: 1024px) calc(100vw - 40px), 50vw"
            className="h-full min-h-64 w-full object-cover"
          />
        </div>
      </section>

      <div className="brand-sheen flex flex-col items-start justify-between gap-5 rounded-[2rem] bg-rose-950 px-7 py-9 text-white shadow-lift sm:flex-row sm:items-center sm:px-10">
        <div className="space-y-1.5">
          <h2 className="font-serif text-2xl tracking-tight sm:text-3xl">
            Measured and matched
          </h2>
          <p className="max-w-md text-sm leading-relaxed text-rose-100/80">
            Shop your size, or let the fit finder choose the trainer and compression for you.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2.5">
          <Link href={ROUTES.SHOP} className={cn(buttonVariants({ size: "lg" }), "bg-gold-soft text-neutral-950 hover:bg-gold-soft/85")}>
            Shop waist trainers
          </Link>
          <Link href={ROUTES.FIT_FINDER} className={cn(buttonVariants({ size: "lg", variant: "outline" }), "border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white")}>
            Fit finder
          </Link>
        </div>
      </div>
    </div>
  );
}
