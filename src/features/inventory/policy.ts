/**
 * Pure inventory reservation policy (framework-free, unit-tested).
 *
 * Model: stockQuantity on the variant is physical on-hand. Checkout holds
 * are InventoryReservation rows (ACTIVE, 15-minute TTL) that do NOT move
 * stock; availability = onHand − active unexpired holds (excluding your
 * own session). Placing an order decrements stock and commits the holds.
 * Unpaid-order payment window (24h, legacy) is kept for Phase 6 sweeps.
 */
export const ORDER_PAYMENT_PROOF_WINDOW_MS = 24 * 60 * 60 * 1000;

export const CHECKOUT_HOLD_TTL_MS = 15 * 60 * 1000;

function assertValidDate(date: Date, label: string): void {
  if (!Number.isFinite(date.getTime())) {
    throw new RangeError(`${label} must be a valid date`);
  }
}

/** Deadline for an order's payment-proof window (legacy 24h semantics). */
export function createReservationExpiry(
  createdAt: Date,
  windowMs: number = ORDER_PAYMENT_PROOF_WINDOW_MS,
): Date {
  assertValidDate(createdAt, "Order creation time");
  return new Date(createdAt.getTime() + windowMs);
}

/** Expiry for a checkout-session hold. */
export function createCheckoutHoldExpiry(now: Date): Date {
  assertValidDate(now, "Checkout start time");
  return new Date(now.getTime() + CHECKOUT_HOLD_TTL_MS);
}

export function isReservationExpired(
  expiresAt: Date | null | undefined,
  now: Date,
): boolean {
  if (!expiresAt) return false;
  return expiresAt.getTime() <= now.getTime();
}

export interface ReservationHoldLike {
  quantity: number;
  status: string;
  expiresAt: Date | string;
  checkoutSessionId?: string | null;
}

function toTime(value: Date | string): number {
  return value instanceof Date ? value.getTime() : new Date(value).getTime();
}

/** A hold counts against availability only while ACTIVE and unexpired. */
export function isHoldActive(hold: ReservationHoldLike, now: Date): boolean {
  return hold.status === "ACTIVE" && toTime(hold.expiresAt) > now.getTime();
}

/** Units held by ACTIVE unexpired reservations, optionally excluding one checkout session (your own). */
export function sumActiveHolds(
  holds: readonly ReservationHoldLike[],
  now: Date,
  excludeCheckoutSessionId?: string | null,
): number {
  return holds
    .filter((hold) => isHoldActive(hold, now))
    .filter(
      (hold) =>
        !excludeCheckoutSessionId || hold.checkoutSessionId !== excludeCheckoutSessionId,
    )
    .reduce((sum, hold) => sum + Math.max(0, hold.quantity), 0);
}

/** Purchasable quantity right now: on-hand minus other shoppers' active holds. */
export function computeAvailableQuantity(
  stockQuantity: number,
  holds: readonly ReservationHoldLike[],
  now: Date,
  excludeCheckoutSessionId?: string | null,
): number {
  return Math.max(0, stockQuantity - sumActiveHolds(holds, now, excludeCheckoutSessionId));
}
