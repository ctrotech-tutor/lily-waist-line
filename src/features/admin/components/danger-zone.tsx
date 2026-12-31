"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Download, Loader2, RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
  clearAllStoreDataAction,
  exportStoreDataAction,
  resetPaymentSettingsAction,
} from "../actions-settings";
import { CLEAR_DATA_CONFIRM_PHRASE } from "../schemas";

type Confirming = "reset" | "clear" | null;

/**
 * Settings danger zone (legacy): JSON export, payment-settings reset,
 * and clear-all-data guarded by the typed confirmation phrase (the
 * server re-validates, audits, and cleans up Auth + storage).
 */
export function DangerZone() {
  const router = useRouter();
  const [confirming, setConfirming] = React.useState<Confirming>(null);
  const [phrase, setPhrase] = React.useState("");
  const [pending, setPending] = React.useState(false);

  const downloadExport = async () => {
    setPending(true);
    try {
      const result = await exportStoreDataAction();
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      const blob = new Blob([result.data.json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = result.data.fileName;
      link.click();
      URL.revokeObjectURL(url);
      toast.success("Export downloaded.");
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setPending(false);
    }
  };

  const handleReset = async () => {
    setPending(true);
    try {
      const result = await resetPaymentSettingsAction();
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success("Payment settings reset to disabled defaults.");
      setConfirming(null);
      router.refresh();
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setPending(false);
    }
  };

  const handleClear = async () => {
    setPending(true);
    try {
      const result = await clearAllStoreDataAction({ confirmPhrase: phrase });
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      const cleared = result.data.cleared;
      toast.success(
        `Cleared ${cleared.users} customers, ${cleared.orders} orders, ${cleared.products} products.`,
      );
      setConfirming(null);
      setPhrase("");
      router.refresh();
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="brand-sheen space-y-4 rounded-[1.5rem] border border-rose-300/80 bg-rose-900/70 p-6 shadow-soft">
      <h2 className="flex items-center gap-3 font-serif text-2xl tracking-tight text-rose-950">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-rose-800 text-white shadow-soft"><AlertTriangle className="size-4.5" aria-hidden /></span> Danger zone
      </h2>
      <p className="text-sm leading-relaxed text-rose-950/75">
        These actions are powerful and audited. Export a backup before clearing data.
      </p>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-800 bg-neutral-100 px-5 py-4 shadow-card">
        <span>
          <span className="block font-semibold tracking-tight text-neutral-950">Export store data (JSON)</span>
          <span className="mt-0.5 block text-sm leading-relaxed text-neutral-500">
            Customers, orders, products and payment configs in one file.
          </span>
        </span>
        <Button type="button" variant="outline" disabled={pending} onClick={() => void downloadExport()}>
          {pending && <Loader2 className="animate-spin" aria-hidden />}
          <Download aria-hidden /> Export
        </Button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-800 bg-neutral-100 px-5 py-4 shadow-card">
        <span>
          <span className="block font-semibold tracking-tight text-neutral-950">Reset payment settings</span>
          <span className="mt-0.5 block text-sm leading-relaxed text-neutral-500">
            Disables Cash App and PayPal and clears destinations.
          </span>
        </span>
        {confirming === "reset" ? (
          <span className="inline-flex items-center gap-2">
            <Button type="button" size="sm" disabled={pending} onClick={() => void handleReset()}>
              {pending && <Loader2 className="animate-spin" aria-hidden />}
              Yes, reset
            </Button>
            <Button type="button" variant="ghost" size="sm" disabled={pending} onClick={() => setConfirming(null)}>
              Cancel
            </Button>
          </span>
        ) : (
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={() => setConfirming("reset")}
            className="border-rose-300 text-rose-300 hover:bg-rose-900"
          >
            <RotateCcw aria-hidden /> Reset
          </Button>
        )}
      </div>

      <div className="rounded-2xl border border-rose-800 bg-neutral-100 px-5 py-4 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span>
            <span className="block font-semibold tracking-tight text-neutral-950">Clear all store data</span>
            <span className="mt-0.5 block text-sm leading-relaxed text-neutral-500">
              Deletes customers (including login accounts), orders, payment proofs, products,
              carts, wishlists, and addresses, along with their stored files. Admins, payment
              settings, coupons, and the audit trail remain.
            </span>
          </span>
          {confirming !== "clear" && (
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={() => setConfirming("clear")}
              className="border-rose-300 text-rose-300 hover:bg-rose-900"
            >
              <Trash2 aria-hidden /> Clear data
            </Button>
          )}
        </div>
        {confirming === "clear" && (
          <form
            className="mt-4 space-y-4 border-t border-rose-800 pt-5"
            onSubmit={(event) => {
              event.preventDefault();
              void handleClear();
            }}
          >
            <div className="space-y-1.5">
              <Label htmlFor="clear-phrase">
                Type <span className="rounded-lg bg-rose-950 px-2 py-0.5 font-mono text-xs font-bold text-white">{CLEAR_DATA_CONFIRM_PHRASE}</span> to confirm
              </Label>
              <Input
                id="clear-phrase"
                value={phrase}
                onChange={(e) => setPhrase(e.target.value)}
                placeholder={CLEAR_DATA_CONFIRM_PHRASE}
                autoComplete="off"
              />
            </div>
            <div className="flex gap-2">
              <Button type="submit" disabled={pending || phrase !== CLEAR_DATA_CONFIRM_PHRASE}>
                {pending && <Loader2 className="animate-spin" aria-hidden />}
                Delete everything
              </Button>
              <Button
                type="button"
                variant="ghost"
                disabled={pending}
                onClick={() => {
                  setConfirming(null);
                  setPhrase("");
                }}
              >
                Cancel
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
