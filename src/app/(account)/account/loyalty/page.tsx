import type { Metadata } from "next";

import { LoyaltyPanel } from "@/features/loyalty/components/loyalty-panel";
import { getLoyaltySummary } from "@/features/loyalty/queries";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Loyalty and referrals" };

export default async function LoyaltyPage() {
  const user = await requireUser();
  const summary = await getLoyaltySummary(user.id);

  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <p className="flex items-center gap-3 text-[0.7rem] font-bold uppercase tracking-[0.22em] text-rose-700">
          <span aria-hidden className="h-px w-8 bg-gold" />
          Loyalty
        </p>
        <div>
          <h2 className="font-serif text-3xl tracking-tight text-neutral-950 sm:text-4xl">
            Loyalty &amp; <em className="italic text-rose-800">referrals</em>
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-neutral-500">
            Earn points on paid orders, redeem them at checkout, and invite friends who will
            love the fit.
          </p>
        </div>
      </div>
      <LoyaltyPanel summary={summary} />
    </div>
  );
}
