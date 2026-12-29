import type { Metadata } from "next";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { ROUTES } from "@/lib/config/routes";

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
    text: "The softest level. Light feels like light structure rather than a squeeze, so it is easy to wear for long stretches at work, running errands, or easing into shapewear. Choose Light if you are new to waist trainers or want comfort first.",
  },
  {
    name: "Medium",
    tagline: "Firm support for training days",
    text: "Our all-rounder. Medium gives a noticeably firmer hold and more visible smoothing under fitted clothes. Choose Medium if you have worn shapewear before, or for workouts and longer active days.",
  },
  {
    name: "High",
    tagline: "Maximum sculpt",
    text: "The firmest level, with the strongest smoothing effect through the waist and midsection. High is a statement fit: expect a snug embrace from the first wear. Choose High for maximum sculpting, and size up if you are between sizes.",
  },
] as const;

export default function SizeGuidePage() {
  return (
    <div className="space-y-10">
      <div className="space-y-3">
        <h1 className="font-serif text-3xl tracking-tight text-neutral-950 sm:text-4xl">
          Size guide
        </h1>
        <p className="leading-relaxed text-neutral-700">
          Waist trainers are sized by your natural waist measurement, not by bra size or jean
          size. Measure once, find your row, and the fit should take care of itself. If you
          are between sizes or unsure, email us before ordering and we will talk it through
          with you.
        </p>
      </div>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-neutral-950">How to measure</h2>
        <ol className="list-decimal space-y-2 pl-5 leading-relaxed text-neutral-700">
          <li>
            Stand tall and relaxed. Find your natural waist, which is the narrowest part of
            your torso, just above your belly button.
          </li>
          <li>
            Wrap a soft tape measure snugly around your waist. It should sit flat against your
            skin without pulling tight or measuring over thick clothing.
          </li>
          <li>
            Read the tape at the end of a normal breath. Write the number down, then match it
            to the chart below.
          </li>
        </ol>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-neutral-950">Waist trainer sizes</h2>
        <div className="overflow-x-auto rounded-2xl border border-neutral-200 bg-white">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead>
              <tr className="border-b border-neutral-200 bg-neutral-50 text-neutral-500">
                <th scope="col" className="px-4 py-3 font-medium">Size</th>
                <th scope="col" className="px-4 py-3 font-medium">US dress size</th>
                <th scope="col" className="px-4 py-3 font-medium">Waist (inches)</th>
                <th scope="col" className="px-4 py-3 font-medium">Waist (cm)</th>
              </tr>
            </thead>
            <tbody>
              {SIZE_ROWS.map((row) => (
                <tr key={row.size} className="border-b border-neutral-100 last:border-0">
                  <td className="px-4 py-3 font-semibold text-neutral-950">{row.size}</td>
                  <td className="px-4 py-3 text-neutral-700">{row.dress}</td>
                  <td className="px-4 py-3 text-neutral-700">{row.waistIn}</td>
                  <td className="px-4 py-3 text-neutral-700">{row.waistCm}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-sm leading-relaxed text-neutral-600">
          Right on a boundary? For Light and Medium compression, your usual clothing size is a
          good starting point. For High compression, size up. A trainer should feel snug and
          supportive, never painful, and never hard to breathe in.
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-neutral-950">Choosing your compression</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {COMPRESSIONS.map((level) => (
            <div key={level.name} className="rounded-2xl border border-neutral-200 bg-white p-5">
              <h3 className="font-serif text-lg text-neutral-950">{level.name}</h3>
              <p className="mt-0.5 text-sm font-medium text-rose-700">{level.tagline}</p>
              <p className="mt-2 text-sm leading-relaxed text-neutral-600">{level.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-neutral-950">Wearing and care notes</h2>
        <ul className="list-disc space-y-2 pl-5 leading-relaxed text-neutral-700">
          <li>
            Start with shorter sessions (a few hours) and build up as you get used to the feel.
          </li>
          <li>
            Many customers wear a thin cotton layer underneath to protect the fabric and the
            skin on hot days.
          </li>
          <li>
            Hand wash in cold water with mild soap, then air dry. Do not wring, bleach, or put
            your trainer in the dryer.
          </li>
          <li>
            Stop wearing it and talk to us if anything feels painful rather than snug. Waist
            trainers are shapewear garments, not medical devices. If you are recovering from
            surgery or childbirth, check in with your healthcare provider before wearing one.
          </li>
        </ul>
        <p className="leading-relaxed text-neutral-700">
          Still deciding between two sizes?{" "}
          <Link
            href={ROUTES.CONTACT}
            className="font-medium text-rose-700 underline-offset-4 hover:underline"
          >
            Email us
          </Link>{" "}
          with your waist measurement, your usual size, and the compression you are eyeing. We
          reply within one business day.
        </p>
      </section>

      <Link href={ROUTES.SHOP} className={buttonVariants()}>
        Shop waist trainers
      </Link>
    </div>
  );
}
