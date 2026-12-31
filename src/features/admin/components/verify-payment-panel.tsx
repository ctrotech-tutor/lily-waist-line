"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { PaymentProofSummary } from "@/features/payments/queries";

import { verifyPaymentAction } from "../actions-orders";

interface VerifyPaymentPanelProps {
  orderId: string;
  proofs: PaymentProofSummary[];
}

const PROOF_STYLES: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-950 ring-amber-300/70",
  VERIFIED: "bg-emerald-100 text-emerald-950 ring-emerald-300/70",
  REJECTED: "bg-rose-800 text-white ring-rose-900/40",
};

/**
 * Per-proof review controls. Approve verifies the proof and marks the
 * order PAID; Reject requires a reason, rejects the proof + order, and
 * restocks inventory (server-side, audited).
 */
export function VerifyPaymentPanel({ orderId, proofs }: VerifyPaymentPanelProps) {
  const router = useRouter();
  const [pendingId, setPendingId] = React.useState<string | null>(null);
  const [rejectingId, setRejectingId] = React.useState<string | null>(null);
  const [reason, setReason] = React.useState("");

  const run = async (
    proofId: string,
    action: "APPROVE" | "REJECT",
    rejectReason?: string,
  ) => {
    setPendingId(proofId);
    try {
      const result = await verifyPaymentAction({
        orderId,
        proofId,
        action,
        reason: rejectReason,
      });
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success(
        action === "APPROVE" ? "Payment approved. Order marked as paid." : "Payment rejected.",
      );
      setRejectingId(null);
      setReason("");
      router.refresh();
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setPendingId(null);
    }
  };

  if (proofs.length === 0) {
    return <p className="rounded-2xl bg-blush/50 px-4 py-3.5 text-sm leading-relaxed text-neutral-600 ring-1 ring-rose-100">No payment proofs uploaded yet.</p>;
  }

  return (
    <ul className="space-y-3">
      {proofs.map((proof) => {
        const pending = pendingId === proof.id;
        const isRejecting = rejectingId === proof.id;
        return (
          <li key={proof.id} className="rounded-2xl border border-rose-800 bg-neutral-100 px-4 py-3.5 shadow-card">
            <div className="flex flex-wrap items-center gap-3">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold tracking-tight text-neutral-950">
                  {proof.fileName}
                </span>
                <span className="block text-xs text-neutral-500">
                  {new Date(proof.uploadedAt).toLocaleString("en-US")}
                  {proof.transactionRef ? ` · Ref ${proof.transactionRef}` : ""}
                </span>
                {proof.rejectionReason && (
                  <span className="mt-1 block rounded-xl bg-rose-900 px-3 py-2 text-xs font-medium leading-relaxed text-rose-200 ring-1 ring-rose-100">
                    “{proof.rejectionReason}”
                  </span>
                )}
              </span>
              <span
                className={cn(
                  "rounded-full px-3 py-1 text-xs font-bold shadow-sm ring-1 ring-inset",
                  PROOF_STYLES[proof.status] ?? "bg-cream text-neutral-700 ring-neutral-300/80",
                )}
              >
                {proof.status.toLowerCase()}
              </span>
              {proof.signedUrl && (
                <a
                  href={proof.signedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full bg-rose-900 px-3.5 py-1.5 text-sm font-semibold text-rose-300 ring-1 ring-rose-200 transition-all hover:bg-rose-900"
                >
                  View proof
                </a>
              )}
            </div>

            {proof.status === "PENDING" && (
              <div className="mt-4 space-y-3 border-t border-rose-800/80 pt-4">
                {isRejecting ? (
                  <div className="space-y-2">
                    <label htmlFor={`reject-reason-${proof.id}`} className="text-sm font-semibold text-neutral-900">
                      Rejection reason (required, shown to the customer)
                    </label>
                    <textarea
                      id={`reject-reason-${proof.id}`}
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      rows={2}
                      maxLength={500}
                      placeholder="e.g. Amount doesn't match the order total"
                      className="w-full rounded-2xl border border-neutral-300 bg-neutral-100 px-4 py-3 text-sm leading-relaxed shadow-sm transition-all placeholder:text-neutral-500 hover:border-rose-300 focus-visible:border-rose-400 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-rose-400/30"
                    />
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        size="sm"
                        disabled={pending || !reason.trim()}
                        onClick={() => void run(proof.id, "REJECT", reason.trim())}
                      >
                        {pending && <Loader2 className="animate-spin" aria-hidden />}
                        Confirm rejection
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={pending}
                        onClick={() => {
                          setRejectingId(null);
                          setReason("");
                        }}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      disabled={pending}
                      onClick={() => void run(proof.id, "APPROVE")}
                    >
                      {pending ? (
                        <Loader2 className="animate-spin" aria-hidden />
                      ) : (
                        <Check aria-hidden />
                      )}
                      Approve payment
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={pending}
                      onClick={() => setRejectingId(proof.id)}
                      className="border-rose-300 text-rose-300 hover:bg-rose-900"
                    >
                      <X aria-hidden /> Reject
                    </Button>
                  </div>
                )}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
