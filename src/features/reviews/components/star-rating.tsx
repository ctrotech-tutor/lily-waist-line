import { Star } from "lucide-react";

import { cn } from "@/lib/utils";

import { displayStarCount } from "../rating";

interface StarRatingProps {
  /** Average rating (fractional ok), or null for no ratings yet. */
  value: number | null;
  sizeClass?: string;
  className?: string;
}

/** Read-only star row. Server-safe (no hooks), used on cards and summaries. */
export function StarRating({ value, sizeClass = "size-4", className }: StarRatingProps) {
  const filled = displayStarCount(value);
  return (
    <span
      className={cn("inline-flex items-center gap-0.5", className)}
      role="img"
      aria-label={
        value === null ? "No ratings yet" : `Rated ${value.toFixed(1)} out of 5 stars`
      }
    >
      {[1, 2, 3, 4, 5].map((index) => (
        <Star
          key={index}
          aria-hidden
          fill={index <= filled ? "currentColor" : "none"}
          className={cn(
            sizeClass,
            index <= filled ? "text-amber-400" : "text-neutral-300",
          )}
        />
      ))}
    </span>
  );
}
