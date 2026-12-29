import "server-only";

import { moneyToNumber } from "@/features/catalog/pricing";
import prisma from "@/lib/db/prisma";

export interface AdminAnalytics {
  ordersTotal: number;
  ordersPaid: number;
  ordersLast30Days: number;
  /** Paid orders as a percentage of all orders placed (0 to 100). */
  paymentCompletionPct: number;
  revenue: number;
  averageOrderValue: number;
  unitsSold: number;
  customersTotal: number;
  customersLast30Days: number;
  pendingProofs: number;
  awaitingPayment: number;
  abandonedCarts: number;
  lowStockVariants: number;
  outOfStockVariants: number;
  backInStockSignupsPending: number;
  reviewsTotal: number;
  reviewsAverage: number | null;
  bundlesActive: number;
  bundleOrders: number;
  bundleDiscountTotal: number;
  loyaltyPointsEarned: number;
  loyaltyPointsRedeemed: number;
  loyaltyPointsReversed: number;
  loyaltyOutstandingPoints: number;
  loyaltyOutstandingValue: number;
  referralBonusesPaid: number;
  photosPublished: number;
  photosPending: number;
  journalPublished: number;
  journalDrafts: number;
  topProducts: Array<{ id: string; name: string; slug: string; unitsSold: number }>;
}

export const EMPTY_ANALYTICS: AdminAnalytics = {
  ordersTotal: 0,
  ordersPaid: 0,
  ordersLast30Days: 0,
  paymentCompletionPct: 0,
  revenue: 0,
  averageOrderValue: 0,
  unitsSold: 0,
  customersTotal: 0,
  customersLast30Days: 0,
  pendingProofs: 0,
  awaitingPayment: 0,
  abandonedCarts: 0,
  lowStockVariants: 0,
  outOfStockVariants: 0,
  backInStockSignupsPending: 0,
  reviewsTotal: 0,
  reviewsAverage: null,
  bundlesActive: 0,
  bundleOrders: 0,
  bundleDiscountTotal: 0,
  loyaltyPointsEarned: 0,
  loyaltyPointsRedeemed: 0,
  loyaltyPointsReversed: 0,
  loyaltyOutstandingPoints: 0,
  loyaltyOutstandingValue: 0,
  referralBonusesPaid: 0,
  photosPublished: 0,
  photosPending: 0,
  journalPublished: 0,
  journalDrafts: 0,
  topProducts: [],
};

const DAY_MS = 24 * 60 * 60 * 1000;

/** Storefront funnel + operations snapshot for the admin analytics page. */
export async function getAdminAnalytics(now: Date = new Date()): Promise<AdminAnalytics> {
  const thirtyDaysAgo = new Date(now.getTime() - 30 * DAY_MS);
  const cartIdleBefore = new Date(now.getTime() - DAY_MS);

  const [
    ordersTotal,
    ordersPaid,
    ordersLast30Days,
    revenueAgg,
    unitsAgg,
    customersTotal,
    customersLast30Days,
    pendingProofs,
    awaitingPayment,
    outOfStockVariants,
    backInStockSignupsPending,
    reviewsTotal,
    reviewsAgg,
    topGroups,
    cartGroups,
    lowStockRows,
    bundlesActive,
    bundleOrders,
    bundleDiscountAgg,
    loyaltyGroups,
    loyaltyOutstandingAgg,
    referralBonusesPaid,
    photosPublished,
    photosPending,
    journalPublished,
    journalDrafts,
  ] = await Promise.all([
    prisma.order.count() as unknown as Promise<number>,
    prisma.order.count({ where: { paymentStatus: "PAID" } }) as unknown as Promise<number>,
    prisma.order.count({
      where: { createdAt: { gte: thirtyDaysAgo } },
    }) as unknown as Promise<number>,
    prisma.order.aggregate({
      where: { paymentStatus: "PAID" },
      _sum: { total: true },
    }) as unknown as Promise<{ _sum: { total: unknown } }>,
    prisma.orderItem.aggregate({
      where: { order: { paymentStatus: "PAID" } },
      _sum: { quantity: true },
    }) as unknown as Promise<{ _sum: { quantity: number | null } }>,
    prisma.user.count({ where: { role: "CUSTOMER", deletedAt: null } }) as unknown as Promise<number>,
    prisma.user.count({
      where: { role: "CUSTOMER", deletedAt: null, createdAt: { gte: thirtyDaysAgo } },
    }) as unknown as Promise<number>,
    prisma.paymentProof.count({
      where: { status: "PENDING" },
    }) as unknown as Promise<number>,
    prisma.order.count({
      where: { paymentStatus: "PENDING", fulfillmentStatus: "PENDING" },
    }) as unknown as Promise<number>,
    prisma.productVariant.count({
      where: {
        deletedAt: null,
        stockQuantity: 0,
        product: { status: "ACTIVE", deletedAt: null },
      },
    }) as unknown as Promise<number>,
    prisma.stockNotification.count({
      where: { notifiedAt: null },
    }) as unknown as Promise<number>,
    prisma.review.count({ where: { isPublished: true } }) as unknown as Promise<number>,
    prisma.review.aggregate({
      where: { isPublished: true },
      _avg: { rating: true },
    }) as unknown as Promise<{ _avg: { rating: number | null } }>,
    prisma.orderItem.groupBy({
      by: ["productId"],
      where: { order: { paymentStatus: "PAID" } },
      _sum: { quantity: true },
      orderBy: { _sum: { quantity: "desc" } },
      take: 5,
    }) as unknown as Promise<
      Array<{ productId: string; _sum: { quantity: number | null } }>
    >,
    prisma.cartItem.groupBy({
      by: ["userId"],
      _max: { updatedAt: true },
      orderBy: { _max: { updatedAt: "asc" } },
      take: 500,
    }) as unknown as Promise<
      Array<{ userId: string; _max: { updatedAt: Date | string | null } }>
    >,
    prisma.productVariant.findMany({
      where: { deletedAt: null, product: { status: "ACTIVE", deletedAt: null } },
      select: { stockQuantity: true, lowStockThreshold: true },
      take: 1000,
    }) as unknown as Promise<Array<{ stockQuantity: number; lowStockThreshold: number }>>,
    prisma.bundle.count({ where: { isActive: true } }) as unknown as Promise<number>,
    prisma.order.count({
      where: { paymentStatus: "PAID", bundleDiscountAmount: { gt: 0 } },
    }) as unknown as Promise<number>,
    prisma.order.aggregate({
      where: { paymentStatus: "PAID" },
      _sum: { bundleDiscountAmount: true },
    }) as unknown as Promise<{ _sum: { bundleDiscountAmount: unknown } }>,
    prisma.loyaltyTransaction.groupBy({
      by: ["type"],
      _sum: { points: true },
    }) as unknown as Promise<Array<{ type: string; _sum: { points: number | null } }>>,
    prisma.user.aggregate({
      where: { role: "CUSTOMER", deletedAt: null },
      _sum: { loyaltyPoints: true },
    }) as unknown as Promise<{ _sum: { loyaltyPoints: number | null } }>,
    prisma.loyaltyTransaction.count({
      where: { type: { in: ["REFERRAL_BONUS", "WELCOME_BONUS"] } },
    }) as unknown as Promise<number>,
    prisma.customerPhoto.count({ where: { isPublished: true } }) as unknown as Promise<number>,
    prisma.customerPhoto.count({ where: { isPublished: false } }) as unknown as Promise<number>,
    prisma.post.count({ where: { status: "PUBLISHED" } }) as unknown as Promise<number>,
    prisma.post.count({ where: { status: "DRAFT" } }) as unknown as Promise<number>,
  ]);

  const revenue = Math.round(moneyToNumber(revenueAgg._sum.total) * 100) / 100;
  const unitsSold = Number(unitsAgg._sum.quantity ?? 0);
  const lowStockVariants = lowStockRows.filter(
    (row) => row.stockQuantity > 0 && row.stockQuantity <= row.lowStockThreshold,
  ).length;
  const abandonedCarts = cartGroups.filter((group) => {
    const latest = group._max.updatedAt;
    if (!latest) return false;
    const time = latest instanceof Date ? latest.getTime() : new Date(latest).getTime();
    return Number.isFinite(time) && time <= cartIdleBefore.getTime();
  }).length;

  let topProducts: AdminAnalytics["topProducts"] = [];
  if (topGroups.length > 0) {
    const ids = topGroups.map((group) => group.productId);
    const products = (await prisma.product.findMany({
      where: { id: { in: ids } },
      select: { id: true, name: true, slug: true },
    })) as unknown as Array<{ id: string; name: string; slug: string }>;
    const byId = new Map(products.map((product) => [product.id, product]));
    topProducts = topGroups
      .map((group) => {
        const product = byId.get(group.productId);
        return {
          id: group.productId,
          name: product?.name ?? "Product",
          slug: product?.slug ?? "",
          unitsSold: Number(group._sum.quantity ?? 0),
        };
      })
      .filter((entry) => entry.unitsSold > 0);
  }

  const loyaltyByType = new Map(
    loyaltyGroups.map((group) => [group.type, Math.abs(Number(group._sum.points ?? 0))]),
  );
  const loyaltyPointsEarned = loyaltyByType.get("EARN") ?? 0;
  const loyaltyPointsRedeemed = loyaltyByType.get("REDEEM") ?? 0;
  const loyaltyPointsReversed =
    (loyaltyByType.get("EARN_REVERSAL") ?? 0) + (loyaltyByType.get("BONUS_REVERSAL") ?? 0);
  const loyaltyOutstandingPoints = Math.max(
    0,
    Number(loyaltyOutstandingAgg._sum.loyaltyPoints ?? 0),
  );

  return {
    ordersTotal,
    ordersPaid,
    ordersLast30Days,
    paymentCompletionPct:
      ordersTotal > 0 ? Math.round((ordersPaid / ordersTotal) * 1000) / 10 : 0,
    revenue,
    averageOrderValue: ordersPaid > 0 ? Math.round((revenue / ordersPaid) * 100) / 100 : 0,
    unitsSold,
    customersTotal,
    customersLast30Days,
    pendingProofs,
    awaitingPayment,
    abandonedCarts,
    lowStockVariants,
    outOfStockVariants,
    backInStockSignupsPending,
    reviewsTotal,
    reviewsAverage: reviewsAgg._avg.rating
      ? Math.round(reviewsAgg._avg.rating * 10) / 10
      : null,
    bundlesActive,
    bundleOrders,
    bundleDiscountTotal: Math.round(moneyToNumber(bundleDiscountAgg._sum.bundleDiscountAmount) * 100) / 100,
    loyaltyPointsEarned,
    loyaltyPointsRedeemed,
    loyaltyPointsReversed,
    loyaltyOutstandingPoints,
    loyaltyOutstandingValue: Math.round((loyaltyOutstandingPoints / 100) * 100) / 100,
    referralBonusesPaid,
    photosPublished,
    photosPending,
    journalPublished,
    journalDrafts,
    topProducts,
  };
}
