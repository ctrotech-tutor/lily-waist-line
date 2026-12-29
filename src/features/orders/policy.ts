import { ORDER_PAYMENT_PROOF_WINDOW_MS } from "@/features/inventory/policy";

/**
 * Pure order lifecycle policy (framework-free, unit-tested).
 * Fulfillment transitions mirror the legacy admin action exactly;
 * unpaid-order expiry uses the 24h payment-proof window (legacy).
 */
export type PaymentStatus = "PENDING" | "PAID" | "REJECTED";
export type FulfillmentStatus =
  | "PENDING"
  | "PROCESSING"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED";

export const VALID_TRANSITIONS: Record<FulfillmentStatus, readonly FulfillmentStatus[]> = {
  PENDING: ["PROCESSING", "CANCELLED"],
  PROCESSING: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
};

export function getNextFulfillmentStatuses(
  current: FulfillmentStatus,
): readonly FulfillmentStatus[] {
  return VALID_TRANSITIONS[current] ?? [];
}

export function canTransitionFulfillment(
  current: FulfillmentStatus,
  next: FulfillmentStatus,
): boolean {
  return VALID_TRANSITIONS[current]?.includes(next) ?? false;
}

export interface OrderLifecycleLike {
  paymentStatus: string;
  fulfillmentStatus: string;
  createdAt: Date | string;
}

/**
 * Customers may cancel online only while unpaid and not yet shipped
 * (admins can cancel paid orders from the admin console pre-shipment).
 */
export function canCustomerCancelOrder(order: OrderLifecycleLike): boolean {
  return (
    order.paymentStatus !== "PAID" &&
    (order.fulfillmentStatus === "PENDING" || order.fulfillmentStatus === "PROCESSING")
  );
}

/**
 * Unpaid-order expiry: past the 24h payment-proof window, still
 * PENDING payment + PENDING fulfillment, and no proof awaiting review
 * (PENDING/VERIFIED proofs keep the order alive for admin handling).
 */
export function canExpireUnpaidOrder(
  order: OrderLifecycleLike,
  proofStatuses: readonly string[],
  now: Date = new Date(),
): boolean {
  if (order.paymentStatus !== "PENDING" || order.fulfillmentStatus !== "PENDING") {
    return false;
  }
  const createdAt =
    order.createdAt instanceof Date ? order.createdAt : new Date(order.createdAt);
  if (!Number.isFinite(createdAt.getTime())) return false;
  if (createdAt.getTime() + ORDER_PAYMENT_PROOF_WINDOW_MS > now.getTime()) return false;
  return !proofStatuses.some((status) => status === "PENDING" || status === "VERIFIED");
}
