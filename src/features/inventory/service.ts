import "server-only";

import prisma from "@/lib/db/prisma";
import { ActionError, ERROR_CODES } from "@/lib/security";

import { sendOrderCancelledEmail } from "@/features/notifications/triggers";
import { canExpireUnpaidOrder } from "@/features/orders/policy";

import {
  ORDER_PAYMENT_PROOF_WINDOW_MS,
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

// ── Order restock + unpaid expiry (Phase 6) ──────────────────
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyClient = any;

/**
 * Return an order's reserved units to stock exactly once: increments each
 * variant by its COMMITTED reservation quantities and marks those
 * reservations RELEASED. Runs inside the caller's transaction.
 * Returns units restocked (0 when already released / nothing committed).
 */
export async function restockOrderInTransaction(
  tx: AnyClient,
  orderId: string,
  now: Date = new Date(),
): Promise<number> {
  const committed = (await tx.inventoryReservation.findMany({
    where: { orderId, status: "COMMITTED" },
    select: { id: true, variantId: true, quantity: true },
  })) as Array<{ id: string; variantId: string; quantity: number }>;
  if (committed.length === 0) return 0;

  const byVariant = new Map<string, number>();
  for (const row of committed) {
    byVariant.set(row.variantId, (byVariant.get(row.variantId) ?? 0) + row.quantity);
  }

  let units = 0;
  for (const [variantId, quantity] of byVariant) {
    await tx.productVariant.update({
      where: { id: variantId },
      data: { stockQuantity: { increment: quantity } },
    });
    units += quantity;
  }

  await tx.inventoryReservation.updateMany({
    where: { orderId, status: "COMMITTED" },
    data: { status: "RELEASED", releasedAt: now },
  });

  return units;
}

/**
 * Cancel + restock orders that stayed unpaid past the 24h payment-proof
 * window with no proof awaiting review. Idempotent; safe to run on a cron.
 */
export async function expireUnpaidOrders(now: Date = new Date()): Promise<number> {
  const deadline = new Date(now.getTime() - ORDER_PAYMENT_PROOF_WINDOW_MS);
  const candidates = (await prisma.order.findMany({
    where: {
      paymentStatus: "PENDING",
      fulfillmentStatus: "PENDING",
      createdAt: { lte: deadline },
    },
    select: {
      id: true,
      orderNumber: true,
      userId: true,
      paymentStatus: true,
      fulfillmentStatus: true,
      createdAt: true,
      paymentProofs: { select: { status: true } },
    },
  })) as unknown as Array<{
    id: string;
    orderNumber: string;
    userId: string;
    paymentStatus: string;
    fulfillmentStatus: string;
    createdAt: Date | string;
    paymentProofs: Array<{ status: string }>;
  }>;

  let expired = 0;
  for (const candidate of candidates) {
    if (
      !canExpireUnpaidOrder(
        candidate,
        candidate.paymentProofs.map((proof) => proof.status),
        now,
      )
    ) {
      continue;
    }

    let expiredThisRun = false;
    await prisma.$transaction(async (tx: never) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const client = tx as any;
      const updated = await client.order.updateMany({
        where: {
          id: candidate.id,
          paymentStatus: "PENDING",
          fulfillmentStatus: "PENDING",
        },
        data: { fulfillmentStatus: "CANCELLED" },
      });
      if (updated.count === 1) {
        await restockOrderInTransaction(client, candidate.id, now);
        expiredThisRun = true;
      }
    });

    if (expiredThisRun) {
      expired += 1;
      // Cancellation email for the expired unpaid order (best-effort).
      const customer = (await prisma.user
        .findUnique({
          where: { id: candidate.userId },
          select: { fullName: true, email: true },
        })
        .catch(() => null)) as unknown as {
        fullName?: unknown;
        email?: unknown;
      } | null;
      if (customer?.email) {
        await sendOrderCancelledEmail(
          { orderNumber: candidate.orderNumber },
          {
            fullName: String(customer.fullName ?? ""),
            email: String(customer.email),
          },
          "This order was cancelled because payment wasn't completed within 24 hours. You're welcome to place a new order anytime.",
        );
      }
    }
  }

  return expired;
}
