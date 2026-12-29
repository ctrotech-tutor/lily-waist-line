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
  PENDING: "bg-amber-100 text-amber-900",
  VERIFIED: "bg-emerald-100 text-emerald-900",
  REJECTED: "bg-rose-100 text-rose-900",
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
    return <p className="text-sm text-neutral-500">No payment proofs uploaded yet.</p>;
  }

  return (
    <ul className="space-y-3">
      {proofs.map((proof) => {
        const pending = pendingId === proof.id;
        const isRejecting = rejectingId === proof.id;
        return (
          <li key={proof.id} className="rounded-xl border border-neutral-200 px-4 py-3">
            <div className="flex flex-wrap items-center gap-3">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-neutral-900">
                  {proof.fileName}
                </span>
                <span className="block text-xs text-neutral-500">
                  {new Date(proof.uploadedAt).toLocaleString("en-US")}
                  {proof.transactionRef ? ` · Ref ${proof.transactionRef}` : ""}
                </span>
                {proof.rejectionReason && (
                  <span className="block text-xs text-rose-700">
                    “{proof.rejectionReason}”
                  </span>
                )}
              </span>
              <span
                className={cn(
                  "rounded-full px-2.5 py-0.5 text-xs font-semibold",
                  PROOF_STYLES[proof.status] ?? "bg-neutral-100 text-neutral-700",
                )}
              >
                {proof.status.toLowerCase()}
              </span>
              {proof.signedUrl && (
                <a
                  href={proof.signedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-medium text-rose-700 underline-offset-4 hover:underline"
                >
                  View proof
                </a>
              )}
            </div>

            {proof.status === "PENDING" && (
              <div className="mt-3 space-y-3">
                {isRejecting ? (
                  <div className="space-y-2">
                    <label htmlFor={`reject-reason-${proof.id}`} className="text-sm font-medium text-neutral-800">
                      Rejection reason (required, shown to the customer)
                    </label>
                    <textarea
                      id={`reject-reason-${proof.id}`}
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      rows={2}
                      maxLength={500}
                      placeholder="e.g. Amount doesn't match the order total"
                      className="w-full rounded-xl border border-neutral-300 px-3.5 py-2 text-sm shadow-sm focus-visible:border-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600/25"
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
                      className="border-rose-300 text-rose-700 hover:bg-rose-50"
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
