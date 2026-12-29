import "server-only";

import { moneyToNumber } from "@/features/catalog/pricing";
import prisma from "@/lib/db/prisma";

import type { AdminOrderSummary, OrderDetail } from "@/features/orders/types";
import { getOrderDetailForViewer } from "@/features/orders/queries";

export interface AdminOrdersFilters {
  q?: string;
  paymentStatus?: string;
  fulfillmentStatus?: string;
  page: number;
  pageSize: number;
}

export interface AdminOrdersResult {
  orders: AdminOrderSummary[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

type Row = Record<string, unknown>;

function iso(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  return value instanceof Date ? value.toISOString() : String(value);
}

/** Paginated admin order list with status/search filters (newest first). */
export async function getAdminOrders(filters: AdminOrdersFilters): Promise<AdminOrdersResult> {
  const where: Row = {};
  if (filters.paymentStatus) where.paymentStatus = filters.paymentStatus;
  if (filters.fulfillmentStatus) where.fulfillmentStatus = filters.fulfillmentStatus;
  if (filters.q) {
    where.OR = [
      { orderNumber: { contains: filters.q, mode: "insensitive" } },
      { user: { OR: [
        { email: { contains: filters.q, mode: "insensitive" } },
        { fullName: { contains: filters.q, mode: "insensitive" } },
      ] } },
    ];
  }

  const [rows, total] = await Promise.all([
    prisma.order.findMany({
      where: where as never,
      include: {
        user: { select: { id: true, fullName: true, email: true } },
        orderItems: { orderBy: { createdAt: "asc" } },
        shipments: { orderBy: { createdAt: "desc" } },
      },
      orderBy: { createdAt: "desc" },
      skip: (filters.page - 1) * filters.pageSize,
      take: filters.pageSize,
    }) as unknown as Promise<Row[]>,
    prisma.order.count({ where: where as never }) as unknown as Promise<number>,
  ]);

  const orders: AdminOrderSummary[] = rows.map((row) => {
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
    const shipments = ((row.shipments as Row[] | undefined) ?? []).map((s) => ({
      id: String(s.id),
      carrier: String(s.carrier),
      trackingNumber: (s.trackingNumber as string | null) ?? null,
      trackingUrl: (s.trackingUrl as string | null) ?? null,
      status: String(s.status),
      estimatedDelivery: (s.estimatedDelivery as string | null) ?? null,
      shippedAt: iso(s.shippedAt),
      deliveredAt: iso(s.deliveredAt),
      createdAt: iso(s.createdAt) ?? "",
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
      shipments,
      user: {
        id: String(user.id ?? ""),
        fullName: String(user.fullName ?? ""),
        email: String(user.email ?? ""),
      },
    };
  });

  return {
    orders,
    total,
    page: filters.page,
    pageSize: filters.pageSize,
    totalPages: Math.max(1, Math.ceil(total / filters.pageSize)),
  };
}

export interface AdminOrderDetailResult {
  order: OrderDetail;
  customer: { id: string; fullName: string; email: string; phone: string | null };
  auditLogs: Array<{
    id: string;
    action: string;
    createdAt: string;
    actorEmail: string | null;
  }>;
}

/** Full admin order detail (customer + recent audit trail). */
export async function getAdminOrderDetail(
  orderId: string,
  admin: { id: string; role: string },
): Promise<AdminOrderDetailResult | null> {
  const order = await getOrderDetailForViewer(orderId, admin);
  if (!order) return null;

  const [userRow, auditRows] = await Promise.all([
    prisma.user.findUnique({
      where: { id: order.userId },
      select: { id: true, fullName: true, email: true, phone: true },
    }) as unknown as Promise<Row | null>,
    prisma.auditLog.findMany({
      where: { entity: "Order", entityId: orderId },
      include: { actor: { select: { email: true } } },
      orderBy: { createdAt: "desc" },
      take: 20,
    }) as unknown as Promise<Row[]>,
  ]);

  return {
    order,
    customer: {
      id: String(userRow?.id ?? order.userId),
      fullName: String(userRow?.fullName ?? ""),
      email: String(userRow?.email ?? ""),
      phone: (userRow?.phone as string | null) ?? null,
    },
    auditLogs: auditRows.map((row) => ({
      id: String(row.id),
      action: String(row.action),
      createdAt: iso(row.createdAt) ?? "",
      actorEmail: ((row.actor as Row | undefined)?.email as string | undefined) ?? null,
    })),
  };
}
