import "server-only";

import prisma from "@/lib/db/prisma";

import { summarizeRatings, type ReviewRatingSummary } from "./rating";
import { NO_ELIGIBILITY, type ReviewEligibility, type ReviewItem } from "./types";

type Row = Record<string, unknown>;

function iso(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  return value === null || value === undefined ? "" : String(value);
}

function mapReview(row: Row): ReviewItem {
  return {
    id: String(row.id),
    authorName: String(row.authorName ?? "Customer"),
    rating: Number(row.rating ?? 0),
    title: (row.title as string | null) ?? null,
    body: String(row.body ?? ""),
    sizePurchased: (row.sizePurchased as string | null) ?? null,
    verifiedPurchase: Boolean(row.verifiedPurchase),
    createdAt: iso(row.createdAt),
  };
}

const REVIEW_SELECT = {
  id: true,
  authorName: true,
  rating: true,
  title: true,
  body: true,
  sizePurchased: true,
  verifiedPurchase: true,
  createdAt: true,
} as const;

/**
 * Published reviews for a product (newest first) plus the rating summary
 * over ALL published ratings. Fails soft to an empty result so the product
 * page never breaks because of the reviews read model.
 */
export async function getProductReviews(
  productId: string,
): Promise<{ reviews: ReviewItem[]; summary: ReviewRatingSummary }> {
  try {
    const [rows, ratingRows] = await Promise.all([
      prisma.review.findMany({
        where: { productId, isPublished: true },
        select: REVIEW_SELECT,
        orderBy: { createdAt: "desc" },
        take: 20,
      }) as unknown as Promise<Row[]>,
      prisma.review.findMany({
        where: { productId, isPublished: true },
        select: { rating: true },
      }) as unknown as Promise<Array<{ rating: number }>>,
    ]);
    return {
      reviews: rows.map(mapReview),
      summary: summarizeRatings(ratingRows.map((r) => Number(r.rating))),
    };
  } catch (error) {
    console.error("[reviews] product reviews query failed:", error);
    return { reviews: [], summary: summarizeRatings([]) };
  }
}

/**
 * Can this customer review this product? Requires a PAID order containing
 * the product (delivered orders qualify, since fulfillment requires PAID).
 * Also returns the customer's existing review for editing.
 */
export async function getReviewEligibility(
  userId: string,
  productId: string,
): Promise<ReviewEligibility> {
  try {
    const existingRow = (await prisma.review.findFirst({
      where: { userId, productId },
      select: REVIEW_SELECT,
    })) as unknown as Row | null;

    const paidItem = (await prisma.orderItem.findFirst({
      where: {
        productId,
        order: { userId, paymentStatus: "PAID" },
      },
      select: {
        variantSizeSnapshot: true,
        order: { select: { id: true } },
      },
    })) as unknown as {
      variantSizeSnapshot: string;
      order: { id: string } | null;
    } | null;

    return {
      canReview: Boolean(paidItem?.order),
      orderId: paidItem?.order?.id ?? null,
      sizePurchased: paidItem?.variantSizeSnapshot ?? null,
      existingReview: existingRow ? mapReview(existingRow) : null,
    };
  } catch (error) {
    console.error("[reviews] eligibility query failed:", error);
    return NO_ELIGIBILITY;
  }
}


export interface StoreReviewSummary {
  average: number | null;
  count: number;
}

/**
 * Site-wide published-review summary for social proof (homepage hero).
 * Throws on query failure like the other read models; callers fail soft.
 */
export async function getReviewSummary(): Promise<StoreReviewSummary> {
  const [count, aggregate] = await Promise.all([
    prisma.review.count({ where: { isPublished: true } }) as unknown as Promise<number>,
    prisma.review.aggregate({
      where: { isPublished: true },
      _avg: { rating: true },
    }) as unknown as Promise<{ _avg: { rating: number | null } }>,
  ]);
  const average =
    aggregate._avg.rating === null
      ? null
      : Math.round(aggregate._avg.rating * 10) / 10;
  return { average, count };
}
