"use client";

import * as React from "react";
import { CheckCircle2, Loader2, UploadCloud } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import { trackStorefrontEvent } from "@/features/observability/client";

import { uploadCustomerPhotoAction } from "../actions-upload";

interface PhotoUploadFormProps {
  orderId: string;
  /** Distinct products on the delivered order to attach the photo to. */
  items: Array<{ productId: string; name: string }>;
}

/** "Share your fit" upload for a delivered order. */
export function PhotoUploadForm({ orderId, items }: PhotoUploadFormProps) {
  const [productId, setProductId] = React.useState(items[0]?.productId ?? "");
  const [submitting, setSubmitting] = React.useState(false);
  const [done, setDone] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const fileRef = React.useRef<HTMLInputElement | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    formData.set("orderId", orderId);
    formData.set("productId", productId);
    setSubmitting(true);
    setError(null);
    try {
      const result = await uploadCustomerPhotoAction(formData);
      if (!result.success) {
        setError(result.error ?? "Upload failed.");
        return;
      }
      setDone(true);
      trackStorefrontEvent({
        eventType: "photo_submitted",
        productId,
        metadata: { source: "order_photo", orderId },
      });
      toast.success("Thanks for sharing your fit.");
      if (fileRef.current) fileRef.current.value = "";
      event.currentTarget.reset();
    } catch {
      setError("We couldn't upload your photo. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <p className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-sm leading-relaxed text-emerald-950">
        <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />
        <span>
          Photo received. It appears on the customer wall after a quick review, usually within a
          day or two.
        </span>
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <p className="text-sm leading-relaxed text-neutral-600">
        Wearing it already? Share a fit photo and help the next customer choose with confidence.
        Photos are reviewed before they appear publicly.
      </p>
      {items.length > 1 && (
        <div>
          <label htmlFor="photo-product" className="text-sm font-semibold text-neutral-900">
            Which trainer is in the photo?
          </label>
          <select
            id="photo-product"
            value={productId}
            onChange={(event) => setProductId(event.target.value)}
            className="mt-1.5 h-11 w-full rounded-2xl border border-neutral-300 bg-neutral-100 px-4 text-sm shadow-sm outline-none transition-all placeholder:text-neutral-500 hover:border-rose-300 focus-visible:border-rose-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-rose-600/20"
          >
            {items.map((item) => (
              <option key={item.productId} value={item.productId}>
                {item.name}
              </option>
            ))}
          </select>
        </div>
      )}
      <div>
        <label htmlFor="photo-file" className="text-sm font-semibold text-neutral-900">
          Photo (JPEG, PNG, WebP, or GIF, up to 5 MB)
        </label>
        <input
          ref={fileRef}
          id="photo-file"
          name="file"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          required
          className="mt-1.5 block w-full rounded-2xl border border-neutral-300 bg-neutral-100 px-4 py-3 text-sm text-neutral-600 shadow-sm file:mr-4 file:cursor-pointer file:rounded-full file:border-0 file:bg-rose-800 file:px-4 file:py-1.5 file:text-sm file:font-semibold file:text-white hover:file:bg-rose-900"
        />
      </div>
      <div>
        <label htmlFor="photo-caption" className="text-sm font-semibold text-neutral-900">
          Caption (optional)
        </label>
        <input
          id="photo-caption"
          name="caption"
          type="text"
          maxLength={200}
          placeholder="e.g. Size M, Medium compression, day 3"
          className="mt-1.5 flex h-11 w-full rounded-2xl border border-neutral-300 bg-neutral-100 px-4 py-2 text-sm shadow-sm outline-none transition-all placeholder:text-neutral-500 hover:border-rose-300 focus-visible:border-rose-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-rose-600/20"
        />
      </div>
      {error && <p className="text-sm font-medium leading-relaxed text-rose-400" role="alert">{error}</p>}
      <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={submitting || !productId}>
        {submitting ? <Loader2 className="animate-spin" aria-hidden /> : <UploadCloud aria-hidden />}
        {submitting ? "Uploading…" : "Share my fit"}
      </Button>
    </form>
  );
}
