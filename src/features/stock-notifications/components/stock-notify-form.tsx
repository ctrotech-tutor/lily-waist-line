"use client";

import * as React from "react";
import { BellRing, CheckCircle2, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import { subscribeStockNotificationAction } from "../actions";

interface StockNotifyFormProps {
  productId: string;
  /** Specific variant when set; null watches the whole product. */
  variantId: string | null;
  /** Human-readable variant context, e.g. "M · HIGH · Black". */
  variantLabel?: string;
}

/** "Notify me" email capture shown when the chosen combination is out of stock. */
export function StockNotifyForm({ productId, variantId, variantLabel }: StockNotifyFormProps) {
  const [email, setEmail] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [done, setDone] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const result = await subscribeStockNotificationAction({ email, productId, variantId });
      if (result.ok) {
        setDone(true);
        toast.success("You're on the list. We'll email you when it's back.");
      } else {
        setError(result.message);
      }
    } catch {
      setError("Something went wrong. Please try again in a moment.");
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <p className="mt-3 flex items-start gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
        <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />
        <span>
          You are on the list. We will email <strong>{email}</strong> the moment
          {variantLabel ? ` ${variantLabel} is` : " it is"} back in stock.
        </span>
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mt-3 rounded-xl bg-rose-900 px-4 py-3.5">
      <p className="flex items-center gap-2 text-sm font-semibold text-neutral-950">
        <BellRing className="size-4 text-rose-400" aria-hidden />
        Want us to tell you when {variantLabel ? "this combination" : "it"} is back?
      </p>
      <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
        <label htmlFor="stock-notify-email" className="sr-only">
          Email for back-in-stock alert
        </label>
        <input
          id="stock-notify-email"
          type="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@example.com"
          autoComplete="email"
          className="min-h-11 min-w-0 flex-1 rounded-full border border-neutral-300 bg-neutral-100 px-4 text-sm shadow-sm outline-none transition-all placeholder:text-neutral-500 hover:border-rose-300 focus-visible:border-rose-400 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-rose-400/30"
        />
        <Button type="submit" disabled={submitting} className="shrink-0">
          {submitting ? (
            <Loader2 className="animate-spin" aria-hidden />
          ) : (
            <BellRing aria-hidden />
          )}
          {submitting ? "Saving…" : "Notify me"}
        </Button>
      </div>
      {error && <p className="mt-2 text-sm text-rose-400">{error}</p>}
      <p className="mt-2 text-xs text-neutral-500">
        One email when it returns. No newsletters, no spam.
      </p>
    </form>
  );
}
