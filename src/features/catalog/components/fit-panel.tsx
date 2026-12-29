import Link from "next/link";
import { BadgeCheck, RotateCcw, Ruler, ShieldCheck, Truck } from "lucide-react";

import { ROUTES } from "@/lib/config/routes";

/**
 * Fit guidance block shown under the buy box. Static, server-rendered,
 * and deliberately plain-spoken: waist trainers live or die on sizing.
 */
export function FitPanel() {
  return (
    <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-5">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-neutral-950">
        <Ruler className="size-4 text-rose-700" aria-hidden /> Find your fit
      </h2>
      <ul className="mt-3 space-y-2 text-sm leading-relaxed text-neutral-600">
        <li>
          <span className="font-medium text-neutral-900">Light</span> is gentle everyday
          shaping for comfort and light structure.
        </li>
        <li>
          <span className="font-medium text-neutral-900">Medium</span> is the all-rounder for
          training days and a firmer feel.
        </li>
        <li>
          <span className="font-medium text-neutral-900">High</span> gives the firmest sculpt.
          If you are between sizes, size up in High.
        </li>
      </ul>
      <Link
        href={ROUTES.SIZE_GUIDE}
        className="mt-3 inline-block text-sm font-medium text-rose-700 underline-offset-4 hover:underline"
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
        <li key={item.title} className="flex gap-2.5">
          <item.icon className="mt-0.5 size-5 shrink-0 text-rose-700" aria-hidden />
          <span>
            <span className="block text-sm font-medium text-neutral-950">{item.title}</span>
            <span className="block text-xs leading-relaxed text-neutral-500">{item.text}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
