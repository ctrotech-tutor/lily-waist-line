/**
 * Pure review rating math (no server/client imports) so it can be unit
 * tested and shared by queries, cards, and the product page summary.
 */

export interface ReviewRatingSummary {
  /** Average rating rounded to one decimal, or null when count is 0. */
  average: number | null;
  count: number;
  /** Number of reviews per star value (5 down to 1). */
  distribution: Record<5 | 4 | 3 | 2 | 1, number>;
}

export function summarizeRatings(ratings: number[]): ReviewRatingSummary {
  const distribution: Record<5 | 4 | 3 | 2 | 1, number> = {
    5: 0,
    4: 0,
    3: 0,
    2: 0,
    1: 0,
  };
  let total = 0;
  for (const raw of ratings) {
    const rating = Math.min(5, Math.max(1, Math.round(raw)));
    if (!Number.isFinite(rating)) continue;
    distribution[rating as 5 | 4 | 3 | 2 | 1] += 1;
    total += rating;
  }
  const count = ratings.length;
  return {
    average: count === 0 ? null : Math.round((total / count) * 10) / 10,
    count,
    distribution,
  };
}

/** Whole-star count to render for a (possibly fractional) average. */
export function displayStarCount(average: number | null): number {
  if (average === null || !Number.isFinite(average)) return 0;
  return Math.min(5, Math.max(0, Math.round(average)));
}

/** Share (0 to 100) of reviews at one star value, for distribution bars. */
export function distributionPercent(summary: ReviewRatingSummary, star: 5 | 4 | 3 | 2 | 1): number {
  if (summary.count === 0) return 0;
  return Math.round((summary.distribution[star] / summary.count) * 100);
}
