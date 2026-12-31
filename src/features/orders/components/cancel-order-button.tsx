"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import { cancelOrderAction } from "../actions-customer";

interface CancelOrderButtonProps {
  orderId: string;
}

/** Two-step customer cancel (unpaid orders only; server re-validates). */
export function CancelOrderButton({ orderId }: CancelOrderButtonProps) {
  const router = useRouter();
  const [confirming, setConfirming] = React.useState(false);
  const [pending, setPending] = React.useState(false);

  const handleCancel = async () => {
    setPending(true);
    try {
      const result = await cancelOrderAction({ orderId });
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success("Order cancelled. Reserved stock was released.");
      router.refresh();
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setPending(false);
    }
  };

  if (!confirming) {
    return (
      <Button
        type="button"
        variant="outline"
        onClick={() => setConfirming(true)}
        className="border-rose-300 text-rose-300 hover:bg-rose-900 hover:text-rose-950"
      >
        Cancel order
      </Button>
    );
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <span className="text-sm font-medium text-neutral-800">Cancel this order?</span>
      <Button
        type="button"
        size="sm"
        disabled={pending}
        onClick={handleCancel}
      >
        {pending && <Loader2 className="animate-spin" aria-hidden />}
        Yes, cancel it
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        disabled={pending}
        onClick={() => setConfirming(false)}
      >
        Keep order
      </Button>
    </span>
  );
}
