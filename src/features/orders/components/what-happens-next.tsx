import { BadgeCheck, Package, Star, Upload, Wallet, type LucideIcon } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface WhatHappensNextProps {
  /** Payment already verified by the team. */
  isPaid: boolean;
  /** Customer has uploaded at least one payment proof screenshot. */
  proofUploaded: boolean;
}

interface Step {
  icon: LucideIcon;
  title: string;
  detail: string;
  state: "done" | "current" | "upcoming";
}

/**
 * "What happens next" journey for the order confirmation page. Because
 * payments are manual (Cash App / PayPal plus a proof screenshot), this
 * spells out the wait in advance: pay, upload proof, we verify, we ship.
 */
export function WhatHappensNext({ isPaid, proofUploaded }: WhatHappensNextProps) {
  const steps: Step[] = [
    {
      icon: Wallet,
      title: isPaid ? "Payment verified" : "Pay by Cash App or PayPal",
      detail: isPaid
        ? "Your payment is confirmed and your order is with our team."
        : "Use the destination and exact total above. Your items stay reserved until your payment window closes.",
      state: isPaid || proofUploaded ? "done" : "current",
    },
    {
      icon: Upload,
      title: proofUploaded ? "Proof received" : "Upload your payment screenshot",
      detail: proofUploaded
        ? "We have your screenshot and will match it to your payment."
        : "Add a clear screenshot of your completed payment on this page so we can match it to your order.",
      state: isPaid || proofUploaded ? "done" : "upcoming",
    },
    {
      icon: BadgeCheck,
      title: "We verify your payment",
      detail:
        "Most payments are verified within one business day. You will get an email the moment yours is confirmed.",
      state: isPaid ? "done" : proofUploaded ? "current" : "upcoming",
    },
    {
      icon: Package,
      title: "We pack and ship",
      detail:
        "Your order ships with tracking, and the tracking link lands in your inbox as soon as it leaves us.",
      state: isPaid ? "current" : "upcoming",
    },
    {
      icon: Star,
      title: "You receive it, and review it",
      detail:
        "Follow your parcel any time from My Orders. Once it is delivered, we would love to hear how it fits.",
      state: "upcoming",
    },
  ];

  return (
    <Card className="border-rose-100/80 shadow-soft">
      <CardHeader>
        <CardTitle className="tracking-tight">What happens next</CardTitle>
        <p className="text-sm text-neutral-500">
          Here is exactly what to expect from here, step by step.
        </p>
      </CardHeader>
      <CardContent>
        <ol className="space-y-5">
          {steps.map((step) => (
            <li key={step.title} className="flex gap-4">
              <span
                className={cn(
                  "flex size-10 shrink-0 items-center justify-center rounded-full",
                  step.state === "done" && "bg-rose-800 text-white shadow-soft",
                  step.state === "current" && "bg-rose-100 text-rose-800 ring-1 ring-rose-300",
                  step.state === "upcoming" && "bg-cream text-neutral-500",
                )}
              >
                <step.icon className="size-5" aria-hidden />
              </span>
              <span className="pt-0.5">
                <span
                  className={cn(
                    "block text-sm font-semibold",
                    step.state === "upcoming" ? "text-neutral-500" : "text-neutral-950",
                  )}
                >
                  {step.title}
                </span>
                <span className="mt-0.5 block text-sm leading-relaxed text-neutral-600">
                  {step.detail}
                </span>
              </span>
            </li>
          ))}
        </ol>
        {!isPaid && !proofUploaded && (
          <p className="mt-6 rounded-2xl border border-rose-100 bg-blush/50 px-4 py-3.5 text-sm leading-relaxed text-neutral-700">
            Paid already but have not uploaded your screenshot yet? We will send a friendly
            reminder before your window closes, so your items stay reserved.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
