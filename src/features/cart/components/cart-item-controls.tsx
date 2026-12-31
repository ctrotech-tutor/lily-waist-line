"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";

import { removeCartItemAction, updateCartItemAction } from "../actions";

interface CartItemControlsProps {
  cartItemId: string;
  quantity: number;
  maxQuantity: number;
}

/** Quantity stepper + remove for a cart line (optimistic via router refresh). */
export function CartItemControls({ cartItemId, quantity, maxQuantity }: CartItemControlsProps) {
  const router = useRouter();
  const [pending, setPending] = React.useState(false);
  const [confirmRemove, setConfirmRemove] = React.useState(false);
  const cap = Math.max(1, maxQuantity);

  const run = async (
    action: () => Promise<{ success: boolean; error?: string }>,
    successMessage?: string,
  ) => {
    setPending(true);
    try {
      const result = await action();
      if (!result.success) {
        toast.error(result.error ?? "Something went wrong. Please try again.");
        return;
      }
      if (successMessage) toast.success(successMessage);
      router.refresh();
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setPending(false);
    }
  };

  const setQuantity = (next: number) => {
    const clamped = Math.max(0, Math.min(cap, next));
    if (clamped === quantity) return;
    void run(() => updateCartItemAction({ cartItemId, quantity: clamped }));
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex items-center rounded-full border border-neutral-300 bg-neutral-100">
        <button
          type="button"
          aria-label="Decrease quantity"
          onClick={() => setQuantity(quantity - 1)}
          disabled={pending || quantity <= 0}
          className="flex h-10 w-10 items-center justify-center text-lg text-neutral-700 disabled:opacity-30"
        >
          −
        </button>
        <span className="w-8 text-center text-sm font-medium" aria-live="polite">
          {pending ? <Loader2 className="mx-auto size-4 animate-spin" aria-hidden /> : quantity}
        </span>
        <button
          type="button"
          aria-label="Increase quantity"
          onClick={() => setQuantity(quantity + 1)}
          disabled={pending || quantity >= cap}
          className="flex h-10 w-10 items-center justify-center text-lg text-neutral-700 disabled:opacity-30"
        >
          +
        </button>
      </div>

      {confirmRemove ? (
        <span className="flex items-center gap-2 text-sm">
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              void run(() => removeCartItemAction({ cartItemId }), "Removed from cart.")
            }
            className="font-medium text-rose-400 underline-offset-4 hover:underline disabled:opacity-50"
          >
            Confirm remove
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => setConfirmRemove(false)}
            className="text-neutral-500 underline-offset-4 hover:underline disabled:opacity-50"
          >
            Cancel
          </button>
        </span>
      ) : (
        <button
          type="button"
          disabled={pending}
          onClick={() => setConfirmRemove(true)}
          className={cn(
            "inline-flex items-center gap-1.5 text-sm font-medium text-neutral-500 underline-offset-4 hover:text-rose-400 hover:underline",
            "disabled:opacity-50",
          )}
        >
          <Trash2 className="size-4" aria-hidden /> Remove
        </button>
      )}
    </div>
  );
}
