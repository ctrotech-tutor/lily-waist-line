import "server-only";

import { moneyToNumber } from "@/features/catalog/pricing";
import { ORDER_PAYMENT_PROOF_WINDOW_MS } from "@/features/inventory/policy";
import prisma from "@/lib/db/prisma";

import type { AdminOrderSummary } from "@/features/orders/types";

type Row = Record<string, unknown>;

function iso(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  return value instanceof Date ? value.toISOString() : String(value);
}

export interface DashboardMetrics {
  revenue: number;
  totalOrders: number;
  pendingPaymentOrders: number;
  processingOrders: number;
  pendingProofs: number;
  expiringUnpaidOrders: number;
  lowStockVariants: number;
  outOfStockVariants: number;
  totalProducts: number;
  activeProducts: number;
  totalCustomers: number;
  recentOrders: AdminOrderSummary[];
}

function mapRecentOrder(row: Row): AdminOrderSummary {
  const user = (row.user as Row | undefined) ?? {};
  const items = ((row.orderItems as Row[] | undefined) ?? []).map((item) => ({
    id: String(item.id),
    productId: String(item.productId),
    variantId: String(item.variantId),
    productName: String(item.productNameSnapshot),
    size: String(item.variantSizeSnapshot),
    compressionLevel: String(item.variantCompressionLevelSnapshot),
    color: (item.variantColorSnapshot as string | null) ?? null,
    sku: String(item.variantSkuSnapshot),
    quantity: Number(item.quantity ?? 0),
    unitPrice: moneyToNumber(item.unitPrice),
    discountAmount: moneyToNumber(item.discountAmount),
  }));
  return {
    id: String(row.id),
    orderNumber: String(row.orderNumber),
    createdAt: iso(row.createdAt) ?? "",
    paymentStatus: String(row.paymentStatus),
    fulfillmentStatus: String(row.fulfillmentStatus),
    paymentMethod: String(row.paymentMethod),
    total: moneyToNumber(row.total),
    currency: String(row.currency ?? "USD"),
    itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
    items,
    shipments: [],
    user: {
      id: String(user.id ?? ""),
      fullName: String(user.fullName ?? ""),
      email: String(user.email ?? ""),
    },
  };
}

/**
 * Dashboard aggregates for /admin. Revenue counts PAID orders only
 * (legacy AdminService semantics); expiring-unpaid counts orders inside
 * the last hour of the 24h proof window with no live proof.
 */
export async function getDashboardMetrics(): Promise<DashboardMetrics> {
  const now = new Date();
  const expiringFrom = new Date(now.getTime() - ORDER_PAYMENT_PROOF_WINDOW_MS);
  const expiringBefore = new Date(expiringFrom.getTime() + 60 * 60 * 1000);

  const [
    revenueRow,
    totalOrders,
    pendingPaymentOrders,
    processingOrders,
    pendingProofs,
    expiringRows,
    lowStockVariants,
    outOfStockVariants,
    totalProducts,
    activeProducts,
    totalCustomers,
    recentRows,
  ] = await Promise.all([
    prisma.order.aggregate({
      where: { paymentStatus: "PAID" },
      _sum: { total: true },
    }) as unknown as Promise<Row>,
    prisma.order.count() as unknown as Promise<number>,
    prisma.order.count({ where: { paymentStatus: "PENDING" } }) as unknown as Promise<number>,
    prisma.order.count({
      where: { fulfillmentStatus: { in: ["PROCESSING", "SHIPPED"] } },
    }) as unknown as Promise<number>,
    prisma.paymentProof.count({ where: { status: "PENDING" } }) as unknown as Promise<number>,
    prisma.order.findMany({
      where: {
        paymentStatus: "PENDING",
        fulfillmentStatus: "PENDING",
        createdAt: { gt: expiringFrom, lte: expiringBefore },
      },
      select: { id: true, paymentProofs: { select: { status: true } } },
    }) as unknown as Promise<Row[]>,
    prisma.productVariant.count({
      where: { deletedAt: null, stockQuantity: { gt: 0, lte: 5 } },
    }) as unknown as Promise<number>,
    prisma.productVariant.count({
      where: { deletedAt: null, stockQuantity: 0 },
    }) as unknown as Promise<number>,
    prisma.product.count({ where: { deletedAt: null } }) as unknown as Promise<number>,
    prisma.product.count({
      where: { deletedAt: null, status: "ACTIVE" },
    }) as unknown as Promise<number>,
    prisma.user.count({
      where: { role: "CUSTOMER", deletedAt: null },
    }) as unknown as Promise<number>,
    prisma.order.findMany({
      include: {
        user: { select: { id: true, fullName: true, email: true } },
        orderItems: { orderBy: { createdAt: "asc" } },
      },
      orderBy: { createdAt: "desc" },
      take: 8,
    }) as unknown as Promise<Row[]>,
  ]);

  const revenueSum = (revenueRow?._sum as Row | undefined)?.total;
  const expiringUnpaidOrders = expiringRows.filter((row) => {
    const proofs = (row.paymentProofs as Row[] | undefined) ?? [];
    return !proofs.some((proof) => proof.status === "PENDING" || proof.status === "VERIFIED");
  }).length;

  return {
    revenue: moneyToNumber(revenueSum),
    totalOrders,
    pendingPaymentOrders,
    processingOrders,
    pendingProofs,
    expiringUnpaidOrders,
    lowStockVariants,
    outOfStockVariants,
    totalProducts,
    activeProducts,
    totalCustomers,
    recentOrders: recentRows.map(mapRecentOrder),
  };
}
