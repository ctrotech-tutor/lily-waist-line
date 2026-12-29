"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { trackStorefrontEvent } from "@/features/observability/client";
import { ROUTES } from "@/lib/config/routes";

import { beginCheckoutAction } from "../actions";

/**
 * "Proceed to checkout" - reserves cart stock for 15 minutes server-side,
 * then routes to /checkout. Surfaces stock conflicts by product name.
 */
export function BeginCheckoutButton() {
  const router = useRouter();
  const [pending, setPending] = React.useState(false);

  const handleBegin = async () => {
    setPending(true);
    try {
      const result = await beginCheckoutAction();
      if (!result.success) {
        toast.error(result.error ?? "We couldn't start checkout. Please try again.");
        router.refresh();
        return;
      }
      trackStorefrontEvent({
        eventType: "checkout_started",
        path: ROUTES.CART,
        metadata: { source: "cart" },
      });
      router.push(ROUTES.CHECKOUT);
    } catch {
      toast.error("We couldn't start checkout. Please try again.");
    } finally {
      setPending(false);
    }
  };

  return (
    <Button type="button" size="lg" className="w-full" onClick={handleBegin} disabled={pending}>
      {pending && <Loader2 className="animate-spin" aria-hidden />}
      {pending ? "Reserving your items…" : "Proceed to checkout"}
    </Button>
  );
}
