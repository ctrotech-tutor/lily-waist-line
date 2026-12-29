import Link from "next/link";
import { BadgeCheck, Feather } from "lucide-react";

import { ROUTES } from "@/lib/config/routes";

import { distributionPercent, type ReviewRatingSummary } from "../rating";
import type { ReviewEligibility, ReviewItem } from "../types";
import { ReviewForm } from "./review-form";
import { StarRating } from "./star-rating";

interface ReviewsSectionProps {
  productId: string;
  productName: string;
  productPath: string;
  reviews: ReviewItem[];
  summary: ReviewRatingSummary;
  eligibility: ReviewEligibility;
  isSignedIn: boolean;
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

/**
 * Product reviews block: rating summary with distribution, the review
 * list, and the verified-buyer form (or sign-in prompt). Server component;
 * only the form is interactive.
 */
export function ReviewsSection({
  productId,
  productName,
  productPath,
  reviews,
  summary,
  eligibility,
  isSignedIn,
}: ReviewsSectionProps) {
  const showForm = eligibility.canReview || Boolean(eligibility.existingReview);
  const stars = [5, 4, 3, 2, 1] as const;

  return (
    <section id="reviews" className="scroll-mt-24 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 className="font-serif text-2xl tracking-tight text-neutral-950">Customer reviews</h2>
        {summary.count > 0 && (
          <p className="flex items-center gap-2 text-sm text-neutral-600">
            <StarRating value={summary.average} />
            <span className="font-semibold text-neutral-950">{summary.average?.toFixed(1)}</span>
            <span>
              ({summary.count} {summary.count === 1 ? "review" : "reviews"})
            </span>
          </p>
        )}
      </div>

      {summary.count > 0 ? (
        <div className="grid gap-6 rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm sm:grid-cols-[auto_1fr] sm:gap-10 sm:p-8">
          <div className="flex flex-col items-start gap-1">
            <span className="font-serif text-5xl leading-none text-neutral-950">
              {summary.average?.toFixed(1)}
            </span>
            <StarRating value={summary.average} sizeClass="size-5" className="mt-2" />
            <span className="text-sm text-neutral-500">
              Based on {summary.count} {summary.count === 1 ? "review" : "reviews"}
            </span>
          </div>
          <ul className="space-y-1.5 self-center">
            {stars.map((star) => (
              <li key={star} className="flex items-center gap-3 text-sm">
                <span className="w-7 shrink-0 text-neutral-600">{star} star</span>
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-neutral-100">
                  <span
                    className="block h-full rounded-full bg-amber-400"
                    style={{ width: `${distributionPercent(summary, star)}%` }}
                  />
                </span>
                <span className="w-10 shrink-0 text-right text-neutral-500">
                  {distributionPercent(summary, star)}%
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-neutral-300 bg-white px-6 py-8 text-center">
          <Feather className="mx-auto size-6 text-neutral-300" aria-hidden />
          <p className="mt-2 font-medium text-neutral-900">No reviews yet</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-neutral-500">
            Be the first to share how it fits. Reviews come from verified buyers who received
            their order.
          </p>
        </div>
      )}

      {reviews.length > 0 && (
        <ul className="divide-y divide-neutral-200 rounded-2xl border border-neutral-200 bg-white px-6 shadow-sm sm:px-8">
          {reviews.map((review) => (
            <li key={review.id} className="py-6">
              <div className="flex flex-wrap items-center gap-2">
                <StarRating value={review.rating} sizeClass="size-3.5" />
                {review.title && (
                  <span className="font-semibold text-neutral-950">{review.title}</span>
                )}
              </div>
              <p className="mt-2 leading-relaxed text-neutral-700">{review.body}</p>
              <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-neutral-500">
                <span className="font-medium text-neutral-700">{review.authorName}</span>
                <span aria-hidden>·</span>
                <span>{formatDate(review.createdAt)}</span>
                {review.sizePurchased && (
                  <>
                    <span aria-hidden>·</span>
                    <span>Size purchased: {review.sizePurchased}</span>
                  </>
                )}
                {review.verifiedPurchase && (
                  <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                    <BadgeCheck className="size-3.5" aria-hidden /> Verified buyer
                  </span>
                )}
              </p>
            </li>
          ))}
        </ul>
      )}

      {showForm ? (
        <ReviewForm
          productId={productId}
          productName={productName}
          verifiedSize={eligibility.sizePurchased}
          initialReview={eligibility.existingReview}
        />
      ) : isSignedIn ? (
        <p className="rounded-2xl border border-neutral-200 bg-neutral-50 px-6 py-5 text-sm leading-relaxed text-neutral-600">
          Reviews are from verified buyers. Once your order for this item is paid, you can
          share your fit and help other shoppers choose with confidence.
        </p>
      ) : (
        <p className="rounded-2xl border border-neutral-200 bg-neutral-50 px-6 py-5 text-sm leading-relaxed text-neutral-600">
          Bought this trainer before?{" "}
          <Link
            href={`${ROUTES.LOGIN}?redirectTo=${encodeURIComponent(productPath)}`}
            className="font-medium text-rose-700 underline-offset-4 hover:underline"
          >
            Sign in
          </Link>{" "}
          with the account you ordered with to write a review.
        </p>
      )}
    </section>
  );
}
