import "server-only";

import prisma from "@/lib/db/prisma";
import { ActionError, ERROR_CODES } from "@/lib/security";

import {
  sendBackInStockEmail,
  sendOrderCancelledEmail,
  sendPaymentReminderEmail,
} from "@/features/notifications/triggers";
import {
  decidePaymentReminder,
  PAYMENT_REMINDER_EARLY_MS,
} from "@/features/payments/reminder-policy";
import { refundOrderRedemption } from "@/features/loyalty/service";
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
      loyaltyPointsRedeemed: true,
      paymentStatus: true,
      fulfillmentStatus: true,
      createdAt: true,
      paymentProofs: { select: { status: true } },
    },
  })) as unknown as Array<{
    id: string;
    orderNumber: string;
    userId: string;
    loyaltyPointsRedeemed: number;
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
    await prisma.$transaction(async (tx) => {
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
        await refundOrderRedemption(client, candidate);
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

/**
 * Send due payment reminders (EARLY at 6h, FINAL at 20h) for unpaid
 * manual-payment orders with no proof uploaded yet. Each order carries
 * its own sent timestamps, so overlapping or repeated runs never double
 * send. Runs before the expiry sweep so the FINAL reminder lands before
 * the 24h cancellation. With a daily scheduler the reminder goes out on
 * the next run after its threshold; hourly schedulers get exact timing.
 */
export async function sendPaymentReminders(now: Date = new Date()): Promise<number> {
  const threshold = new Date(now.getTime() - PAYMENT_REMINDER_EARLY_MS);
  const candidates = (await prisma.order.findMany({
    where: {
      paymentStatus: "PENDING",
      fulfillmentStatus: "PENDING",
      createdAt: { lte: threshold },
      paymentReminderFinalAt: null,
    },
    select: {
      id: true,
      orderNumber: true,
      paymentMethod: true,
      createdAt: true,
      paymentReminderEarlyAt: true,
      paymentReminderFinalAt: true,
      user: { select: { email: true, fullName: true } },
      paymentProofs: { select: { id: true }, take: 1 },
    },
    orderBy: { createdAt: "asc" },
    take: 100,
  })) as unknown as Array<{
    id: string;
    orderNumber: string;
    paymentMethod: string;
    createdAt: Date | string;
    paymentReminderEarlyAt: Date | string | null;
    paymentReminderFinalAt: Date | string | null;
    user: { email: string; fullName: string } | null;
    paymentProofs: Array<{ id: string }>;
  }>;

  let sent = 0;
  for (const candidate of candidates) {
    const stage = decidePaymentReminder(
      {
        createdAt: candidate.createdAt,
        paymentStatus: "PENDING",
        fulfillmentStatus: "PENDING",
        hasProof: candidate.paymentProofs.length > 0,
        paymentReminderEarlyAt: candidate.paymentReminderEarlyAt,
        paymentReminderFinalAt: candidate.paymentReminderFinalAt,
      },
      now,
    );
    if (!stage || !candidate.user) continue;

    try {
      await sendPaymentReminderEmail(
        {
          id: candidate.id,
          orderNumber: candidate.orderNumber,
          paymentMethod: candidate.paymentMethod,
          createdAt: candidate.createdAt,
        },
        { email: candidate.user.email, fullName: candidate.user.fullName },
        stage,
      );
      await prisma.order.update({
        where: { id: candidate.id },
        data:
          stage === "FINAL"
            ? { paymentReminderFinalAt: now }
            : { paymentReminderEarlyAt: now },
      });
      sent += 1;
    } catch (error) {
      console.error("[payment-reminders] failed for order", candidate.orderNumber, error);
    }
  }
  return sent;
}

/**
 * Email customers who asked for a back-in-stock alert and whose variant
 * (or, for product-wide signups, any variant) is available again.
 * Each signup is stamped notifiedAt after sending, so repeated runs
 * never double-email. Best effort per row.
 */
export async function sendBackInStockAlerts(now: Date = new Date()): Promise<number> {
  const pending = (await prisma.stockNotification.findMany({
    where: { notifiedAt: null },
    include: {
      product: {
        select: {
          id: true,
          name: true,
          slug: true,
          status: true,
          variants: {
            where: { deletedAt: null },
            select: { stockQuantity: true },
          },
        },
      },
      variant: {
        select: {
          size: true,
          compressionLevel: true,
          color: true,
          stockQuantity: true,
          deletedAt: true,
        },
      },
    },
    orderBy: { createdAt: "asc" },
    take: 100,
  })) as unknown as Array<{
    id: string;
    email: string;
    productId: string;
    variantId: string | null;
    product: {
      id: string;
      name: string;
      slug: string;
      status: string;
      variants: Array<{ stockQuantity: number }>;
    } | null;
    variant: {
      size: string;
      compressionLevel: string;
      color: string | null;
      stockQuantity: number;
      deletedAt: Date | string | null;
    } | null;
  }>;

  let sent = 0;
  for (const signup of pending) {
    const product = signup.product;
    if (!product || product.status !== "ACTIVE") continue;

    let variantLabel: string | null = null;
    let eligible = false;
    if (signup.variantId) {
      const variant = signup.variant;
      if (!variant || variant.deletedAt) continue;
      eligible = variant.stockQuantity > 0;
      variantLabel = `${variant.size} · ${variant.compressionLevel}${
        variant.color ? ` · ${variant.color}` : ""
      }`;
    } else {
      eligible = product.variants.some((variant) => variant.stockQuantity > 0);
    }
    if (!eligible) continue;

    try {
      await sendBackInStockEmail({
        email: signup.email,
        productId: product.id,
        productSlug: product.slug,
        productName: product.name,
        variantLabel,
      });
      await prisma.stockNotification.update({
        where: { id: signup.id },
        data: { notifiedAt: now },
      });
      sent += 1;
    } catch (error) {
      console.error("[back-in-stock] failed for signup", signup.id, error);
    }
  }
  return sent;
}

// Abandoned-cart reminders live with the cart feature; re-exported so
// the cron route has a single sweep surface.
export { sendCartReminders } from "@/features/cart/reminders";
