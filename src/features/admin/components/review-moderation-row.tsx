"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck, EyeOff, Loader2, RotateCcw } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { StarRating } from "@/features/reviews/components/star-rating";

import { setReviewPublishedAction } from "../actions-reviews";
import type { AdminReviewListItem } from "../queries-reviews";

interface ReviewModerationRowProps {
  review: AdminReviewListItem;
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

/** One review in the admin moderation list, with publish/hide toggle. */
export function ReviewModerationRow({ review }: ReviewModerationRowProps) {
  const router = useRouter();
  const [published, setPublished] = React.useState(review.isPublished);
  const [pending, setPending] = React.useState(false);

  const toggle = async () => {
    const next = !published;
    setPending(true);
    try {
      const result = await setReviewPublishedAction({ reviewId: review.id, isPublished: next });
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      setPublished(next);
      toast.success(next ? "Review is now visible on the storefront." : "Review hidden from the storefront.");
      router.refresh();
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setPending(false);
    }
  };

  return (
    <li className="px-5 py-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <StarRating value={review.rating} sizeClass="size-3.5" />
        <span
          className={
            published
              ? "rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-900"
              : "rounded-full bg-neutral-200 px-2.5 py-0.5 text-xs font-semibold text-neutral-600"
          }
        >
          {published ? "Visible" : "Hidden"}
        </span>
        {review.verifiedPurchase && (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
            <BadgeCheck className="size-3.5" aria-hidden /> Verified buyer
          </span>
        )}
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={toggle}
          disabled={pending}
          className="ml-auto"
        >
          {pending ? (
            <Loader2 className="animate-spin" aria-hidden />
          ) : published ? (
            <EyeOff aria-hidden />
          ) : (
            <RotateCcw aria-hidden />
          )}
          {pending ? "Saving…" : published ? "Hide" : "Show"}
        </Button>
      </div>

      {review.title && <p className="mt-2 font-semibold text-neutral-950">{review.title}</p>}
      <p className="mt-1 leading-relaxed text-neutral-700">{review.body}</p>
      <p className="mt-2 text-xs text-neutral-500">
        {review.authorName}
        {review.customerEmail ? ` (${review.customerEmail})` : ""}
        {" · "}
        {review.productName}
        {review.sizePurchased ? ` · Size purchased: ${review.sizePurchased}` : ""}
        {" · "}
        {formatDate(review.createdAt)}
      </p>
    </li>
  );
}
