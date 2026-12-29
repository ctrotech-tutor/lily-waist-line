import type { Metadata } from "next";

import { LoyaltyPanel } from "@/features/loyalty/components/loyalty-panel";
import { getLoyaltySummary } from "@/features/loyalty/queries";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Loyalty and referrals" };

export default async function LoyaltyPage() {
  const user = await requireUser();
  const summary = await getLoyaltySummary(user.id);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-2xl text-neutral-950">Loyalty and referrals</h2>
        <p className="mt-1 text-sm text-neutral-500">
          Earn points on paid orders, redeem them at checkout, and invite friends who will love the fit.
        </p>
      </div>
      <LoyaltyPanel summary={summary} />
    </div>
  );
}
