"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Star } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { trackStorefrontEvent } from "@/features/observability/client";
import { cn } from "@/lib/utils";

import { submitReviewAction } from "../actions";
import type { ReviewItem } from "../types";

interface ReviewFormProps {
  productId: string;
  productName: string;
  /** Size from the qualifying paid order, shown as a hint. */
  verifiedSize: string | null;
  /** The customer's existing review when editing. */
  initialReview?: ReviewItem | null;
}

const FIELD_CLASS =
  "w-full rounded-xl border border-neutral-300 bg-white px-3 py-2.5 text-sm text-neutral-900 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600/25";

/** Verified-buyer review form with interactive star picker. */
export function ReviewForm({ productId, productName, verifiedSize, initialReview }: ReviewFormProps) {
  const router = useRouter();
  const [rating, setRating] = React.useState(initialReview?.rating ?? 0);
  const [hovered, setHovered] = React.useState(0);
  const [title, setTitle] = React.useState(initialReview?.title ?? "");
  const [body, setBody] = React.useState(initialReview?.body ?? "");
  const [pending, setPending] = React.useState(false);

  const activeStars = hovered || rating;

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (rating === 0) {
      toast.error("Please choose a star rating first.");
      return;
    }
    setPending(true);
    try {
      const result = await submitReviewAction({
        productId,
        rating,
        title: title.trim() ? title.trim() : undefined,
        body,
        sizePurchased: verifiedSize,
      });
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      trackStorefrontEvent({
        eventType: "review_submitted",
        productId,
        metadata: { source: "product_page", rating, edited: result.data.edited },
      });
      toast.success(
        result.data.edited
          ? "Your review has been updated. Thank you!"
          : "Thank you! Your review is live.",
      );
      router.refresh();
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setPending(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
      <div>
        <h3 className="font-medium text-neutral-950">
          {initialReview ? "Edit your review" : `Review ${productName}`}
        </h3>
        {verifiedSize && (
          <p className="mt-0.5 text-xs text-neutral-500">
            You bought size {verifiedSize}. We will show that with your review.
          </p>
        )}
      </div>

      <div>
        <span className="text-sm font-medium text-neutral-900" id="review-rating-label">
          Your rating
        </span>
        <div
          className="mt-1.5 flex items-center gap-1"
          role="radiogroup"
          aria-labelledby="review-rating-label"
          onMouseLeave={() => setHovered(0)}
        >
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={rating === value}
              aria-label={`${value} star${value === 1 ? "" : "s"}`}
              onClick={() => setRating(value)}
              onMouseEnter={() => setHovered(value)}
              className="rounded-full p-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600/40"
            >
              <Star
                aria-hidden
                fill={value <= activeStars ? "currentColor" : "none"}
                className={cn(
                  "size-7 transition-colors",
                  value <= activeStars ? "text-amber-400" : "text-neutral-300",
                )}
              />
            </button>
          ))}
          <span className="ml-2 text-sm text-neutral-500">
            {activeStars === 0 ? "Tap to rate" : `${activeStars} of 5`}
          </span>
        </div>
      </div>

      <div>
        <label htmlFor="review-title" className="text-sm font-medium text-neutral-900">
          Headline <span className="font-normal text-neutral-400">(optional)</span>
        </label>
        <input
          id="review-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={120}
          placeholder="Sum it up in a line"
          className={cn(FIELD_CLASS, "mt-1.5")}
        />
      </div>

      <div>
        <label htmlFor="review-body" className="text-sm font-medium text-neutral-900">
          How did it fit and feel?
        </label>
        <textarea
          id="review-body"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          required
          rows={4}
          maxLength={2000}
          placeholder="Tell other shoppers about the fit, comfort, and quality. Did you size up or down?"
          className={cn(FIELD_CLASS, "mt-1.5 resize-y")}
        />
        <p className="mt-1 text-right text-xs text-neutral-400">{body.trim().length}/2000</p>
      </div>

      <Button type="submit" disabled={pending} className="w-full sm:w-auto sm:px-8">
        {pending && <Loader2 className="animate-spin" aria-hidden />}
        {pending ? "Posting…" : initialReview ? "Update review" : "Post review"}
      </Button>
    </form>
  );
}
