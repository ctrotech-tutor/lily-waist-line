"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { deleteProductAction, setProductStatusAction } from "../actions-products";
import { PRODUCT_STATUSES } from "../schemas";

interface ProductRowActionsProps {
  productId: string;
  status: string;
  hasOrderHistory: boolean;
}

/** Inline status switcher + two-step delete for the products list. */
export function ProductRowActions({
  productId,
  status,
  hasOrderHistory,
}: ProductRowActionsProps) {
  const router = useRouter();
  const [currentStatus, setCurrentStatus] = React.useState(status);
  const [pending, setPending] = React.useState(false);
  const [confirmingDelete, setConfirmingDelete] = React.useState(false);

  const handleStatus = async (next: string) => {
    const previous = currentStatus;
    setCurrentStatus(next);
    setPending(true);
    try {
      const result = await setProductStatusAction({
        productId,
        status: next as (typeof PRODUCT_STATUSES)[number],
      });
      if (!result.success) {
        setCurrentStatus(previous);
        toast.error(result.error);
        return;
      }
      toast.success(`Product ${next.toLowerCase()}.`);
      router.refresh();
    } catch {
      setCurrentStatus(previous);
      toast.error("Something went wrong. Please try again.");
    } finally {
      setPending(false);
    }
  };

  const handleDelete = async () => {
    setPending(true);
    try {
      const result = await deleteProductAction({ productId });
      if (!result.success) {
        toast.error(result.error);
        setConfirmingDelete(false);
        return;
      }
      toast.success("Product deleted.");
      router.refresh();
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setPending(false);
    }
  };

  return (
    <span className="flex items-center gap-2">
      <select
        aria-label="Product status"
        value={currentStatus}
        disabled={pending}
        onChange={(event) => void handleStatus(event.target.value)}
        className="h-9 rounded-lg border border-neutral-300 bg-white px-2 text-sm shadow-sm focus-visible:border-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600/25"
      >
        {PRODUCT_STATUSES.map((option) => (
          <option key={option} value={option}>
            {option.charAt(0) + option.slice(1).toLowerCase()}
          </option>
        ))}
      </select>
      {hasOrderHistory ? (
        <span className="text-xs text-neutral-400" title="Has order history — archive instead of deleting">
          Has orders
        </span>
      ) : confirmingDelete ? (
        <span className="inline-flex items-center gap-1.5">
          <Button type="button" size="sm" disabled={pending} onClick={() => void handleDelete()}>
            {pending && <Loader2 className="animate-spin" aria-hidden />}
            Confirm delete
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={pending}
            onClick={() => setConfirmingDelete(false)}
          >
            Keep
          </Button>
        </span>
      ) : (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={pending}
          onClick={() => setConfirmingDelete(true)}
          className="text-rose-700 hover:bg-rose-50"
          aria-label="Delete product"
        >
          <Trash2 aria-hidden />
        </Button>
      )}
    </span>
  );
}

export function productStatusClassName(status: string): string {
  return cn(
    "inline-flex rounded-full px-2.5 py-1 text-xs font-semibold",
    status === "ACTIVE" && "bg-emerald-100 text-emerald-900",
    status === "DRAFT" && "bg-amber-100 text-amber-900",
    status === "ARCHIVED" && "bg-neutral-200 text-neutral-600",
  );
}
