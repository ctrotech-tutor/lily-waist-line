"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { trackStorefrontEvent } from "@/features/observability/client";

import { uploadPaymentProofAction } from "../actions-proof";

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/gif"];

interface ProofUploadFormProps {
  orderId: string;
}

/** Upload a payment screenshot (private bucket; admin-reviewed). */
export function ProofUploadForm({ orderId }: ProofUploadFormProps) {
  const router = useRouter();
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = React.useState<string | null>(null);
  const [transactionRef, setTransactionRef] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    setError(null);
    if (!file) {
      setFileName(null);
      return;
    }
    if (!ALLOWED.includes(file.type)) {
      setError("Proof must be a JPEG, PNG, WebP, or GIF image.");
      event.target.value = "";
      setFileName(null);
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("Proof image must be 5 MB or smaller.");
      event.target.value = "";
      setFileName(null);
      return;
    }
    setFileName(file.name);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const file = inputRef.current?.files?.[0];
    if (!file) {
      setError("Please choose a screenshot or photo of your payment.");
      return;
    }

    setPending(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append("orderId", orderId);
      formData.append("file", file);
      if (transactionRef.trim()) formData.append("transactionRef", transactionRef.trim());

      const result = await uploadPaymentProofAction(formData);
      if (!result.success) {
        setError(result.error ?? "Upload failed. Please try again.");
        return;
      }
      trackStorefrontEvent({
        eventType: "payment_proof_uploaded",
        metadata: { source: "payment_proof", orderId },
      });
      toast.success("Payment proof uploaded. We'll verify it shortly.");
      setFileName(null);
      setTransactionRef("");
      if (inputRef.current) inputRef.current.value = "";
      router.refresh();
    } catch {
      setError("Upload failed. Please try again.");
    } finally {
      setPending(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="proof-file">Payment screenshot</Label>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex w-full flex-col items-center gap-2 rounded-2xl border border-dashed border-neutral-300 bg-neutral-50 px-4 py-6 text-center transition-colors hover:border-rose-400 hover:bg-rose-50/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600"
        >
          <ImagePlus className="size-8 text-neutral-400" aria-hidden />
          <span className="text-sm font-medium text-neutral-800">
            {fileName ?? "Choose an image"}
          </span>
          <span className="text-xs text-neutral-500">JPEG, PNG, WebP, or GIF, up to 5 MB. Private. Only our team can view it.</span>
        </button>
        <input
          ref={inputRef}
          id="proof-file"
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          className="hidden"
          aria-label="Upload payment proof image"
          onChange={handleFileChange}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="transaction-ref">
          Transaction reference <span className="font-normal text-neutral-400">(optional)</span>
        </Label>
        <Input
          id="transaction-ref"
          value={transactionRef}
          onChange={(e) => setTransactionRef(e.target.value)}
          placeholder="e.g. Cash App confirmation code"
          maxLength={100}
        />
      </div>

      {error && (
        <p className="text-sm text-rose-600" role="alert">{error}</p>
      )}

      <Button type="submit" size="lg" className="w-full" disabled={pending || !fileName}>
        {pending && <Loader2 className="animate-spin" aria-hidden />}
        {pending ? "Uploading…" : "Upload proof"}
      </Button>
    </form>
  );
}
