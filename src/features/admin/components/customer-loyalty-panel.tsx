"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { adjustCustomerPointsAction } from "../actions-customers";
import type { AdminCustomerDetail } from "../queries-customers";

function formatDate(value: string | null) {
  if (!value) return "Never";
  return new Date(value).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function CustomerLoyaltyPanel({
  loyalty,
  userId,
}: {
  loyalty: AdminCustomerDetail["loyalty"];
  userId: string;
}) {
  const router = useRouter();
  const [delta, setDelta] = React.useState("");
  const [note, setNote] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const points = Number(delta);
    if (!Number.isInteger(points) || points === 0) {
      toast.error("Enter a whole-number point adjustment other than zero. Use a minus sign to remove points.");
      return;
    }
    setSaving(true);
    try {
      const result = await adjustCustomerPointsAction({
        userId,
        delta: points,
        note: note.trim() || undefined,
      });
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success(`Loyalty balance updated to ${result.data.balance.toLocaleString()} points.`);
      setDelta("");
      setNote("");
      router.refresh();
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="brand-sheen rounded-[1.35rem] border border-rose-800 bg-rose-900/80 px-5 py-5 shadow-card">
        <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-rose-300">
          <Sparkles className="size-4" aria-hidden /> Current balance
        </p>
        <p className="mt-2 font-serif text-4xl tracking-tight text-neutral-950">
          {loyalty.points.toLocaleString()} points
        </p>
        <p className="mt-1.5 text-sm leading-relaxed text-neutral-600">
          Worth ${(loyalty.pointsValue).toFixed(2)} off merchandise. Every 100 points equals $1.00,
          and points never cover shipping.
        </p>
      </div>

      <dl className="space-y-2 text-sm">
        <div className="flex justify-between gap-4">
          <dt className="text-neutral-500">Referral code</dt>
          <dd className="font-semibold text-neutral-950">{loyalty.referralCode ?? "Not assigned"}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-neutral-500">Last loyalty reminder</dt>
          <dd className="font-semibold text-neutral-950">{formatDate(loyalty.lastLoyaltyReminderAt)}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-neutral-500">Last referral invite</dt>
          <dd className="font-semibold text-neutral-950">{formatDate(loyalty.lastReferralInviteAt)}</dd>
        </div>
      </dl>

      <form onSubmit={handleSubmit} className="space-y-4 border-t border-rose-800/80 pt-5">
        <div className="space-y-1.5">
          <Label htmlFor="points-delta">Adjust points</Label>
          <Input
            id="points-delta"
            type="number"
            step="1"
            value={delta}
            onChange={(event) => setDelta(event.target.value)}
            placeholder="Example: 100 or -50"
            disabled={saving}
          />
          <p className="text-xs leading-relaxed text-neutral-500">
            Positive adds points. Negative removes points. The balance is clamped at zero.
          </p>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="points-note">Reason shown in the ledger</Label>
          <Input
            id="points-note"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Goodwill adjustment after a delivery delay"
            disabled={saving}
            maxLength={240}
          />
        </div>
        <Button type="submit" disabled={saving} className="w-full">
          {saving ? <Loader2 className="animate-spin" aria-hidden /> : null}
          Save adjustment
        </Button>
      </form>

      <div className="border-t border-rose-800/80 pt-5">
        <h3 className="text-sm font-bold uppercase tracking-[0.12em] text-neutral-500">Recent point activity</h3>
        {loyalty.transactions.length === 0 ? (
          <p className="mt-3 rounded-2xl bg-blush/40 px-4 py-3 text-sm text-neutral-500 ring-1 ring-rose-100">No loyalty transactions yet.</p>
        ) : (
          <ul className="mt-3 space-y-2.5">
            {loyalty.transactions.slice(0, 8).map((tx) => (
              <li key={tx.id} className="flex items-start justify-between gap-3 rounded-2xl border border-rose-800/80 bg-neutral-100 px-4 py-3 text-sm shadow-sm">
                <span>
                  <span className="font-semibold tracking-tight text-neutral-950">{tx.type.replaceAll("_", " ")}</span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-neutral-500">
                    {formatDate(tx.createdAt)}
                    {tx.note ? ` · ${tx.note}` : ""}
                  </span>
                </span>
                <span className={`rounded-full px-3 py-1 font-serif text-base font-bold shadow-sm ring-1 ring-inset ${tx.points >= 0 ? "bg-emerald-50 text-emerald-800 ring-emerald-200" : "bg-rose-900 text-rose-300 ring-rose-200"}`}>
                  {tx.points >= 0 ? "+" : ""}
                  {tx.points.toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
