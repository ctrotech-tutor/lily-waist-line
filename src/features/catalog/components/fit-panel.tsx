import Link from "next/link";
import { BadgeCheck, RotateCcw, Ruler, ShieldCheck, Truck } from "lucide-react";

import { ROUTES } from "@/lib/config/routes";

/**
 * Fit guidance block shown under the buy box. Static, server-rendered,
 * and deliberately plain-spoken: waist trainers live or die on sizing.
 */
export function FitPanel() {
  return (
    <div className="brand-sheen rounded-[1.75rem] border border-rose-700/70 bg-gradient-to-br from-rose-900 to-cream p-6 shadow-card">
      <h2 className="flex items-center gap-3 font-serif text-2xl font-semibold text-neutral-950">
        <span className="flex size-9 items-center justify-center rounded-full bg-rose-700 text-rose-50 shadow-soft">
          <Ruler className="size-4" aria-hidden />
        </span>
        Find your fit
      </h2>
      <ul className="mt-3 space-y-2 text-sm leading-relaxed text-neutral-600">
        <li>
          <span className="font-bold text-rose-300">Light</span> is gentle everyday
          shaping for comfort and light structure.
        </li>
        <li>
          <span className="font-bold text-rose-300">Medium</span> is the all-rounder for
          training days and a firmer feel.
        </li>
        <li>
          <span className="font-bold text-rose-300">High</span> gives the firmest sculpt.
          If you are between sizes, size up in High.
        </li>
      </ul>
      <Link
        href={ROUTES.SIZE_GUIDE}
        className="mt-4 inline-block text-sm font-bold text-rose-300 underline-offset-4 hover:underline"
      >
        Read the size guide and how to measure
      </Link>
    </div>
  );
}

const TRUST_ITEMS = [
  {
    icon: Truck,
    title: "Flat $10 tracked shipping",
    text: "Every order ships with tracking by email.",
  },
  {
    icon: RotateCcw,
    title: "30-day easy returns",
    text: "Unworn, unwashed, tags attached.",
  },
  {
    icon: BadgeCheck,
    title: "Human-verified payments",
    text: "We confirm your payment proof within one business day.",
  },
  {
    icon: ShieldCheck,
    title: "Private proof uploads",
    text: "Only our team can view your payment screenshot.",
  },
] as const;

/** Reassurance row under the buy box, tuned for manual payments. */
export function ProductTrustRow() {
  return (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {TRUST_ITEMS.map((item) => (
        <li key={item.title} className="flex gap-3">
          <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-rose-900 text-rose-300">
            <item.icon className="size-4" aria-hidden />
          </span>
          <span>
            <span className="block text-sm font-medium text-neutral-950">{item.title}</span>
            <span className="block text-xs leading-relaxed text-neutral-500">{item.text}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
