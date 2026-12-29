import "server-only";

import { moneyToNumber } from "@/features/catalog/pricing";
import prisma from "@/lib/db/prisma";

import type {
  OrderDetail,
  OrderItemSummary,
  OrderSummary,
  ShipmentSummary,
} from "./types";

type Row = Record<string, unknown>;

function iso(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  return value instanceof Date ? value.toISOString() : String(value);
}

function mapItem(row: Row): OrderItemSummary {
  return {
    id: String(row.id),
    productId: String(row.productId),
    variantId: String(row.variantId),
    productName: String(row.productNameSnapshot),
    size: String(row.variantSizeSnapshot),
    compressionLevel: String(row.variantCompressionLevelSnapshot),
    color: (row.variantColorSnapshot as string | null) ?? null,
    sku: String(row.variantSkuSnapshot),
    quantity: Number(row.quantity ?? 0),
    unitPrice: moneyToNumber(row.unitPrice),
    discountAmount: moneyToNumber(row.discountAmount),
  };
}

function mapShipment(row: Row): ShipmentSummary {
  return {
    id: String(row.id),
    carrier: String(row.carrier),
    trackingNumber: (row.trackingNumber as string | null) ?? null,
    trackingUrl: (row.trackingUrl as string | null) ?? null,
    status: String(row.status),
    estimatedDelivery: (row.estimatedDelivery as string | null) ?? null,
    shippedAt: iso(row.shippedAt),
    deliveredAt: iso(row.deliveredAt),
    createdAt: iso(row.createdAt) ?? "",
  };
}

function mapOrder(row: Row, detailed: boolean): OrderSummary | OrderDetail {
  const items = ((row.orderItems as Row[] | undefined) ?? []).map(mapItem);
  const summary: OrderSummary = {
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
    shipments: ((row.shipments as Row[] | undefined) ?? []).map(mapShipment),
  };
  if (!detailed) return summary;

  const detail: OrderDetail = {
    ...summary,
    userId: String(row.userId),
    subtotal: moneyToNumber(row.subtotal),
    shippingFee: moneyToNumber(row.shippingFee),
    taxAmount: moneyToNumber(row.taxAmount),
    discountAmount: moneyToNumber(row.discountAmount),
    bundleDiscountAmount: moneyToNumber(row.bundleDiscountAmount),
    loyaltyDiscountAmount: moneyToNumber(row.loyaltyDiscountAmount),
    loyaltyPointsRedeemed: Number(row.loyaltyPointsRedeemed ?? 0),
    couponCode: (row.couponCode as string | null) ?? null,
    paymentRecipient: (row.paymentRecipient as string | null) ?? null,
    paymentUrl: (row.paymentUrl as string | null) ?? null,
    paidAt: iso(row.paidAt),
    fulfilledAt: iso(row.fulfilledAt),
    shipping: {
      firstName: String(row.shippingFirstName ?? ""),
      lastName: String(row.shippingLastName ?? ""),
      company: (row.shippingCompany as string | null) ?? null,
      addressLine1: String(row.shippingAddressLine1 ?? ""),
      addressLine2: (row.shippingAddressLine2 as string | null) ?? null,
      city: String(row.shippingCity ?? ""),
      state: String(row.shippingState ?? ""),
      postalCode: String(row.shippingPostalCode ?? ""),
      country: String(row.shippingCountry ?? ""),
      phone: (row.shippingPhone as string | null) ?? null,
    },
  };
  return detail;
}

const ORDER_INCLUDE = {
  orderItems: true,
  shipments: { orderBy: { shippedAt: "desc" } },
} as const;

/** Signed-in customer's orders, newest first. */
export async function getUserOrders(userId: string): Promise<OrderSummary[]> {
  const rows = (await prisma.order.findMany({
    where: { userId },
    include: ORDER_INCLUDE,
    orderBy: { createdAt: "desc" },
    take: 50,
  })) as unknown as Row[];
  return rows.map((row) => mapOrder(row, false) as OrderSummary);
}

/**
 * Single order for a viewer: owner or admin only (null otherwise,
 * including when the order does not exist).
 */
export async function getOrderDetailForViewer(
  orderId: string,
  viewer: { id: string; role: string },
): Promise<OrderDetail | null> {
  const row = (await prisma.order.findUnique({
    where: { id: orderId },
    include: ORDER_INCLUDE,
  })) as unknown as Row | null;
  if (!row) return null;
  if (row.userId !== viewer.id && viewer.role !== "ADMIN") return null;
  return mapOrder(row, true) as OrderDetail;
}
