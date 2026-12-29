"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { updatePaymentConfigurationsAction } from "../actions-settings";

interface PaymentSettingsFormProps {
  initial: {
    cashAppEnabled: boolean;
    cashAppHandle: string;
    paypalEnabled: boolean;
    paypalEmail: string;
    paypalHandle: string;
  };
}

/** Cash App / PayPal destination settings (legacy fields + validation). */
export function PaymentSettingsForm({ initial }: PaymentSettingsFormProps) {
  const router = useRouter();
  const [cashAppEnabled, setCashAppEnabled] = React.useState(initial.cashAppEnabled);
  const [cashAppHandle, setCashAppHandle] = React.useState(initial.cashAppHandle);
  const [paypalEnabled, setPaypalEnabled] = React.useState(initial.paypalEnabled);
  const [paypalEmail, setPaypalEmail] = React.useState(initial.paypalEmail);
  const [paypalHandle, setPaypalHandle] = React.useState(initial.paypalHandle);
  const [pending, setPending] = React.useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setPending(true);
    try {
      const result = await updatePaymentConfigurationsAction({
        cashAppEnabled,
        cashAppHandle: cashAppHandle.trim() || undefined,
        paypalEnabled,
        paypalEmail: paypalEmail.trim() || undefined,
        paypalHandle: paypalHandle.trim() || undefined,
      });
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success("Payment settings saved.");
      router.refresh();
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setPending(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <fieldset className="space-y-4 rounded-[1.35rem] border border-rose-100 bg-blush/30 p-5">
        <legend className="px-2 text-xs font-bold uppercase tracking-[0.14em] text-rose-900">Cash App (US customers)</legend>
        <label className="flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-neutral-900">
          <input
            type="checkbox"
            checked={cashAppEnabled}
            onChange={(e) => setCashAppEnabled(e.target.checked)}
            className="size-4 accent-rose-700"
          />
          Enable Cash App at checkout
        </label>
        <div className="space-y-1.5">
          <Label htmlFor="cashapp-handle">Cash App handle</Label>
          <Input
            id="cashapp-handle"
            value={cashAppHandle}
            onChange={(e) => setCashAppHandle(e.target.value)}
            placeholder="$LilyWaistLine"
            disabled={!cashAppEnabled}
          />
          <p className="text-xs leading-relaxed text-neutral-500">Customers see this handle (and a cash.app link) after ordering.</p>
        </div>
      </fieldset>

      <fieldset className="space-y-4 rounded-[1.35rem] border border-rose-100 bg-blush/30 p-5">
        <legend className="px-2 text-xs font-bold uppercase tracking-[0.14em] text-rose-900">PayPal (international customers)</legend>
        <label className="flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-neutral-900">
          <input
            type="checkbox"
            checked={paypalEnabled}
            onChange={(e) => setPaypalEnabled(e.target.checked)}
            className="size-4 accent-rose-700"
          />
          Enable PayPal at checkout
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="paypal-email">PayPal email</Label>
            <Input
              id="paypal-email"
              type="email"
              value={paypalEmail}
              onChange={(e) => setPaypalEmail(e.target.value)}
              placeholder="payments@yourstore.com"
              disabled={!paypalEnabled}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="paypal-handle">PayPal.Me handle (optional)</Label>
            <Input
              id="paypal-handle"
              value={paypalHandle}
              onChange={(e) => setPaypalHandle(e.target.value)}
              placeholder="YourStore"
              disabled={!paypalEnabled}
            />
          </div>
        </div>
        <p className="text-xs leading-relaxed text-neutral-500">
          Provide an email and/or a PayPal.Me handle. A handle gives customers a one-click payment link with the amount already filled in.
        </p>
      </fieldset>

      <Button type="submit" disabled={pending}>
        {pending && <Loader2 className="animate-spin" aria-hidden />}
        Save payment settings
      </Button>
    </form>
  );
}
