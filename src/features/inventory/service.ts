import "server-only";

import prisma from "@/lib/db/prisma";
import { ActionError, ERROR_CODES } from "@/lib/security";

import {
  computeAvailableQuantity,
  createCheckoutHoldExpiry,
  type ReservationHoldLike,
} from "./policy";

/**
 * Inventory reservation engine (server-only).
 *
 * Lifecycle:
 *  begin checkout  → ACTIVE holds (15-min TTL, checkoutSessionId link)
 *  place order     → holds COMMITTED + stock decremented (checkout tx)
 *  abandon/expire  → RELEASED (session restart) or EXPIRED (cron sweep)
 *
 * Holds never move stockQuantity; availability is computed live as
 * onHand − active unexpired holds, so expiry needs no compensating writes.
 */

const HOLD_SELECT = {
  quantity: true,
  status: true,
  expiresAt: true,
  checkoutSessionId: true,
} as const;

async function loadHolds(
  variantId: string,
  now: Date,
): Promise<ReservationHoldLike[]> {
  return (await prisma.inventoryReservation.findMany({
    where: { variantId, status: "ACTIVE", expiresAt: { gt: now } },
    select: HOLD_SELECT,
  })) as unknown as ReservationHoldLike[];
}

/** Units a shopper (optionally excluding their own session holds) can still buy. */
export async function getAvailableQuantity(
  variantId: string,
  opts?: { excludeCheckoutSessionId?: string | null; now?: Date },
): Promise<number> {
  const now = opts?.now ?? new Date();
  const variant = (await prisma.productVariant.findUnique({
    where: { id: variantId },
    select: { stockQuantity: true },
  })) as unknown as { stockQuantity: number } | null;
  if (!variant) return 0;

  const holds = await loadHolds(variantId, now);
  return computeAvailableQuantity(
    variant.stockQuantity,
    holds,
    now,
    opts?.excludeCheckoutSessionId ?? null,
  );
}

/** Release all ACTIVE holds for a checkout session (restart/abandon). */
export async function releaseCheckoutSession(sessionId: string): Promise<number> {
  const result = (await prisma.inventoryReservation.updateMany({
    where: { checkoutSessionId: sessionId, status: "ACTIVE" },
    data: { status: "RELEASED", releasedAt: new Date() },
  })) as unknown as { count: number };
  return result.count;
}

/** Cron sweep: expire ACTIVE holds past their TTL. Returns count expired. */
export async function sweepExpiredReservations(now: Date = new Date()): Promise<number> {
  const result = (await prisma.inventoryReservation.updateMany({
    where: { status: "ACTIVE", expiresAt: { lte: now } },
    data: { status: "EXPIRED" },
  })) as unknown as { count: number };
  return result.count;
}

interface CartLineForReservation {
  cartItemId: string;
  variantId: string;
  quantity: number;
  productName: string;
}

/**
 * Create ACTIVE checkout holds for every cart line.
 * Throws ActionError(INSUFFICIENT_STOCK) naming the first unavailable item.
 * Callers release the shopper's previous session holds first.
 */
export async function reserveCartItems(
  lines: readonly CartLineForReservation[],
  checkoutSessionId: string,
  now: Date = new Date(),
): Promise<number> {
  const expiresAt = createCheckoutHoldExpiry(now);

  for (const line of lines) {
    const available = await getAvailableQuantity(line.variantId, {
      excludeCheckoutSessionId: checkoutSessionId,
      now,
    });
    if (line.quantity > available) {
      throw new ActionError(
        ERROR_CODES.INSUFFICIENT_STOCK,
        available <= 0
          ? `${line.productName} just sold out. Please review your cart.`
          : `Only ${available} available for ${line.productName}. Please adjust your cart.`,
      );
    }
  }

  for (const line of lines) {
    await prisma.inventoryReservation.create({
      data: {
        variantId: line.variantId,
        quantity: line.quantity,
        status: "ACTIVE",
        expiresAt,
        cartItemId: line.cartItemId,
        checkoutSessionId,
      },
    });
  }

  return lines.length;
}
