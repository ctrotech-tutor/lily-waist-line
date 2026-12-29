import "server-only";

import prisma from "@/lib/db/prisma";

import {
  generateReferralCode,
  normalizeReferralCode,
  pointsForAmount,
  REFERRAL_BONUS_POINTS,
  WELCOME_BONUS_POINTS,
} from "./policy";

/**
 * Loyalty ledger writes. Every mutation runs inside the caller's
 * transaction (tx client passed in) so points always move atomically
 * with the order change that caused them. Balances clamp at zero for
 * reversals; the ledger records the amount actually applied.
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type TxClient = any;

interface ApplyOptions {
  type: string;
  orderId?: string | null;
  relatedUserId?: string | null;
  note?: string | null;
}

/** Apply a signed point delta and write the ledger row. Returns new balance. */
export async function applyPoints(
  client: TxClient,
  userId: string,
  delta: number,
  options: ApplyOptions,
): Promise<number> {
  const user = (await client.user.findUnique({
    where: { id: userId },
    select: { loyaltyPoints: true },
  })) as { loyaltyPoints: number } | null;
  if (!user) {
    console.error("[loyalty] applyPoints for missing user", userId);
    return 0;
  }
  const balance = Number(user.loyaltyPoints ?? 0);
  const applied = Math.max(0, balance + delta) - balance;
  if (!Number.isInteger(delta) || delta === 0 || applied === 0) return balance;

  const balanceAfter = balance + applied;
  await client.user.update({
    where: { id: userId },
    data: { loyaltyPoints: balanceAfter },
  });
  await client.loyaltyTransaction.create({
    data: {
      userId,
      orderId: options.orderId ?? null,
      relatedUserId: options.relatedUserId ?? null,
      type: options.type,
      points: applied,
      balanceAfter,
      note: options.note ?? null,
    },
  });
  return balanceAfter;
}

/** Spend points on an order (inside the place-order transaction). */
export async function redeemPoints(
  client: TxClient,
  input: { userId: string; points: number; orderId: string; orderNumber: string },
): Promise<void> {
  if (input.points <= 0) return;
  await applyPoints(client, input.userId, -input.points, {
    type: "REDEEM",
    orderId: input.orderId,
    note: `Redeemed on order ${input.orderNumber}`,
  });
}

/**
 * Credit earnings when a payment is verified: 1 point per $1 paid, plus
 * one-time referral bonuses on the buyer's first paid order (100 to the
 * referrer, 50 welcome to the buyer). Caller guarantees this runs once,
 * on the PENDING to PAID transition inside its transaction.
 */
export async function creditOrderEarnings(
  client: TxClient,
  input: { orderId: string; orderNumber: string; userId: string; totalDollars: number },
): Promise<void> {
  const earned = pointsForAmount(input.totalDollars);
  if (earned > 0) {
    await applyPoints(client, input.userId, earned, {
      type: "EARN",
      orderId: input.orderId,
      note: `Earned on order ${input.orderNumber}`,
    });
  }

  const priorPaid = (await client.order.count({
    where: { userId: input.userId, paymentStatus: "PAID", id: { not: input.orderId } },
  })) as number;
  if (priorPaid > 0) return;

  const buyer = (await client.user.findUnique({
    where: { id: input.userId },
    select: { referredByUserId: true },
  })) as { referredByUserId: string | null } | null;
  const referrerId = buyer?.referredByUserId;
  if (!referrerId || referrerId === input.userId) return;

  const already = (await client.loyaltyTransaction.findFirst({
    where: { userId: referrerId, relatedUserId: input.userId, type: "REFERRAL_BONUS" },
    select: { id: true },
  })) as { id: string } | null;
  if (already) return;

  await applyPoints(client, input.userId, WELCOME_BONUS_POINTS, {
    type: "WELCOME_BONUS",
    orderId: input.orderId,
    relatedUserId: referrerId,
    note: "Welcome bonus for joining through a referral",
  });
  await applyPoints(client, referrerId, REFERRAL_BONUS_POINTS, {
    type: "REFERRAL_BONUS",
    orderId: input.orderId,
    relatedUserId: input.userId,
    note: "Referral bonus: their first paid order",
  });
}

/**
 * Return redeemed points when an order is cancelled before completion.
 * Idempotent: a REDEEM_REFUND row for the order means it already ran,
 * so every cancellation path can call this safely.
 */
export async function refundOrderRedemption(
  client: TxClient,
  order: { id: string; userId: string; loyaltyPointsRedeemed: number },
): Promise<void> {
  const redeemed = Number(order.loyaltyPointsRedeemed ?? 0);
  if (redeemed <= 0) return;
  const existing = (await client.loyaltyTransaction.findFirst({
    where: { orderId: order.id, type: "REDEEM_REFUND" },
    select: { id: true },
  })) as { id: string } | null;
  if (existing) return;
  await applyPoints(client, order.userId, redeemed, {
    type: "REDEEM_REFUND",
    orderId: order.id,
    note: "Points returned: the order did not complete",
  });
}

/**
 * Reverse earnings and referral bonuses when a PAID order is cancelled.
 * Idempotent per ledger row; balances clamp at zero.
 */
export async function reverseOrderEarnings(
  client: TxClient,
  order: { id: string; userId: string },
): Promise<void> {
  const earn = (await client.loyaltyTransaction.findFirst({
    where: { orderId: order.id, type: "EARN" },
    select: { points: true },
  })) as { points: number } | null;
  if (earn) {
    const reversed = (await client.loyaltyTransaction.findFirst({
      where: { orderId: order.id, type: "EARN_REVERSAL" },
      select: { id: true },
    })) as { id: string } | null;
    if (!reversed) {
      await applyPoints(client, order.userId, -Number(earn.points), {
        type: "EARN_REVERSAL",
        orderId: order.id,
        note: "Cancelled order: earned points reversed",
      });
    }
  }

  const bonuses = (await client.loyaltyTransaction.findMany({
    where: { orderId: order.id, type: { in: ["REFERRAL_BONUS", "WELCOME_BONUS"] } },
    select: { userId: true, relatedUserId: true, points: true },
  })) as Array<{ userId: string; relatedUserId: string | null; points: number }>;

  for (const bonus of bonuses) {
    const existing = (await client.loyaltyTransaction.findFirst({
      where: {
        orderId: order.id,
        userId: bonus.userId,
        type: "BONUS_REVERSAL",
        relatedUserId: bonus.relatedUserId,
      },
      select: { id: true },
    })) as { id: string } | null;
    if (existing) continue;
    await applyPoints(client, bonus.userId, -Number(bonus.points), {
      type: "BONUS_REVERSAL",
      orderId: order.id,
      relatedUserId: bonus.relatedUserId,
      note: "Cancelled order: referral bonus reversed",
    });
  }
}

/** Standalone admin adjustment (own transaction). Returns new balance. */
export async function adjustUserPoints(input: {
  userId: string;
  delta: number;
  note?: string | null;
}): Promise<number> {
  return prisma.$transaction(async (tx) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const client = tx as any;
    return applyPoints(client, input.userId, input.delta, {
      type: "ADMIN_ADJUST",
      note: input.note ?? "Adjusted by the Lily Waist Line team",
    });
  });
}

/** Find the user who owns a referral code, ignoring self-referrals. */
export async function resolveReferrerUserId(
  code: string | null | undefined,
  selfUserId: string,
): Promise<string | null> {
  const normalized = normalizeReferralCode(code);
  if (!normalized) return null;
  const owner = (await prisma.user.findUnique({
    where: { referralCode: normalized },
    select: { id: true },
  })) as { id: string } | null;
  return owner && owner.id !== selfUserId ? owner.id : null;
}

/** Generate a referral code that is not already assigned to another user. */
export async function generateUniqueReferralCode(): Promise<string> {
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const candidate = generateReferralCode();
    const existing = (await prisma.user.findUnique({
      where: { referralCode: candidate },
      select: { id: true },
    })) as { id: string } | null;
    if (!existing) return candidate;
  }
  throw new Error("Could not generate a unique referral code.");
}

/** Backfill a referral code for accounts created before Tier 3. */
export async function ensureUserReferralCode(
  userId: string,
  currentCode?: string | null,
): Promise<string | null> {
  if (currentCode) return currentCode;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const candidate = await generateUniqueReferralCode();
    const updated = (await prisma.user.updateMany({
      where: { id: userId, referralCode: null },
      data: { referralCode: candidate },
    })) as { count: number };
    if (updated.count === 1) return candidate;
    const current = (await prisma.user.findUnique({
      where: { id: userId },
      select: { referralCode: true },
    })) as { referralCode: string | null } | null;
    if (current?.referralCode) return current.referralCode;
  }
  return null;
}
