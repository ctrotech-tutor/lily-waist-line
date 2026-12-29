"use client";

import * as React from "react";
import { Check, Copy, Gift, Sparkles, Users } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/config/routes";

import type { LoyaltySummary } from "../queries";

const TYPE_LABELS: Record<string, string> = {
  EARN: "Earned from an order",
  EARN_REVERSAL: "Order earnings reversed",
  REDEEM: "Points redeemed",
  REDEEM_REFUND: "Points returned",
  REFERRAL_BONUS: "Referral bonus",
  WELCOME_BONUS: "Welcome bonus",
  BONUS_REVERSAL: "Referral bonus reversed",
  ADMIN_ADJUST: "Points adjustment",
};

function formatPoints(points: number): string {
  const formatted = Math.abs(points).toLocaleString();
  return points > 0 ? `+${formatted}` : points < 0 ? `-${formatted}` : "0";
}

export function LoyaltyPanel({ summary }: { summary: LoyaltySummary }) {
  const [copied, setCopied] = React.useState(false);
  const referralPath = summary.referralCode
    ? `${ROUTES.SIGNUP}?ref=${summary.referralCode}`
    : null;

  const copyReferralLink = async () => {
    if (!referralPath) return;
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${referralPath}`);
      setCopied(true);
      toast.success("Referral link copied.");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Copy this link from the address bar or try again.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-rose-100 bg-rose-50/70 p-5">
          <Sparkles className="size-5 text-rose-700" aria-hidden />
          <p className="mt-3 text-3xl font-semibold tracking-tight text-neutral-950">
            {summary.balance.toLocaleString()}
          </p>
          <p className="mt-1 text-sm text-neutral-600">
            Points available. 100 points equals $1.00 off merchandise.
          </p>
        </div>
        <div className="rounded-2xl border border-neutral-200 bg-white p-5">
          <Users className="size-5 text-rose-700" aria-hidden />
          <p className="mt-3 text-3xl font-semibold tracking-tight text-neutral-950">
            {summary.friendsJoined.toLocaleString()}
          </p>
          <p className="mt-1 text-sm text-neutral-600">Friends who joined with your code.</p>
        </div>
        <div className="rounded-2xl border border-neutral-200 bg-white p-5">
          <Gift className="size-5 text-rose-700" aria-hidden />
          <p className="mt-3 text-3xl font-semibold tracking-tight text-neutral-950">
            {summary.referralBonusEarned.toLocaleString()}
          </p>
          <p className="mt-1 text-sm text-neutral-600">Referral bonus points earned.</p>
        </div>
      </div>

      <div className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6">
        <h3 className="font-serif text-xl text-neutral-950">Share and earn 100 points</h3>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-neutral-600">
          Send your link to a friend. When they create an account with it and complete their
          first paid order, you both receive bonus points: 100 for you and 50 as their welcome
          bonus. You also earn 1 point for every $1 on your own paid orders.
        </p>
        {summary.referralCode ? (
          <div className="mt-5 space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <span className="rounded-full bg-neutral-950 px-4 py-2 text-sm font-semibold tracking-[0.18em] text-white">
                {summary.referralCode}
              </span>
              <Button type="button" variant="outline" onClick={copyReferralLink}>
                {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
                {copied ? "Copied" : "Copy referral link"}
              </Button>
            </div>
            <p className="break-all text-sm text-neutral-500">{referralPath}</p>
          </div>
        ) : (
          <p className="mt-4 text-sm text-neutral-500">
            Your personal referral code is being prepared. Check back soon.
          </p>
        )}
      </div>

      <div className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6">
        <h3 className="font-serif text-xl text-neutral-950">Recent activity</h3>
        {summary.transactions.length === 0 ? (
          <p className="mt-3 text-sm leading-relaxed text-neutral-500">
            No points activity yet. Points appear here after a paid order is verified.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-neutral-100">
            {summary.transactions.map((transaction) => (
              <li key={transaction.id} className="flex items-start justify-between gap-4 py-3">
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-neutral-950">
                    {TYPE_LABELS[transaction.type] ?? "Points activity"}
                  </span>
                  {transaction.note && (
                    <span className="mt-0.5 block text-sm text-neutral-500">{transaction.note}</span>
                  )}
                  <span className="mt-0.5 block text-xs text-neutral-400">
                    {new Date(transaction.createdAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </span>
                </span>
                <span
                  className={
                    transaction.points >= 0
                      ? "shrink-0 text-sm font-semibold text-emerald-700"
                      : "shrink-0 text-sm font-semibold text-neutral-900"
                  }
                >
                  {formatPoints(transaction.points)} pts
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
