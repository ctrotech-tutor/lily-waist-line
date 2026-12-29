import { roundMoney } from "@/features/checkout/totals";

/**
 * Loyalty points policy. Pure + unit-tested.
 *
 * Earn: 1 point per $1 of a paid order total.
 * Redeem: 100 points = $1.00 off merchandise (never shipping), capped by
 * balance and by the merchandise amount still due after bundle/coupon
 * discounts. Referral bonuses: 100 points to the referrer and a 50 point
 * welcome bonus to a referred customer's first paid order.
 */

export const POINTS_PER_DOLLAR = 1;
export const POINTS_FOR_ONE_DOLLAR = 100;
export const WELCOME_BONUS_POINTS = 50;
export const REFERRAL_BONUS_POINTS = 100;
export const REFERRAL_COOKIE_NAME = "lwl-ref";

export function pointsForAmount(totalDollars: number): number {
  if (!Number.isFinite(totalDollars) || totalDollars <= 0) return 0;
  return Math.floor(totalDollars) * POINTS_PER_DOLLAR;
}

export function discountForPoints(points: number): number {
  const safe = Math.max(0, Math.floor(points));
  return roundMoney(safe / POINTS_FOR_ONE_DOLLAR);
}

export interface LoyaltyRedemption {
  pointsUsed: number;
  discountAmount: number;
}

export function computeLoyaltyRedemption(input: {
  balance: number;
  requestedPoints: number;
  merchandiseAmount: number;
}): LoyaltyRedemption {
  const balance = Math.max(0, Math.floor(input.balance || 0));
  const requested = Math.max(0, Math.floor(input.requestedPoints || 0));
  const merchandiseCents = Math.max(
    0,
    Math.floor(roundMoney(Math.max(0, input.merchandiseAmount)) * 100),
  );
  const pointsUsed = Math.min(requested, balance, merchandiseCents);
  return { pointsUsed, discountAmount: discountForPoints(pointsUsed) };
}

/** Max whole points a customer could redeem against a merchandise amount. */
export function maxRedeemablePoints(balance: number, merchandiseAmount: number): number {
  return computeLoyaltyRedemption({
    balance,
    requestedPoints: Number.POSITIVE_INFINITY,
    merchandiseAmount,
  }).pointsUsed;
}

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789" as const;

/** Normalize user-entered referral codes before lookup. */
export function normalizeReferralCode(value: string | null | undefined): string | null {
  if (!value) return null;
  const code = value.trim().toUpperCase();
  return /^[A-Z2-9]{8}$/.test(code) ? code : null;
}

/** Unambiguous 8-character referral code (no 0/O/1/I lookalikes). */
export function generateReferralCode(rand: () => number = Math.random): string {
  let code = "";
  for (let i = 0; i < 8; i += 1) {
    const index = Math.floor(rand() * CODE_ALPHABET.length) % CODE_ALPHABET.length;
    code += CODE_ALPHABET[index];
  }
  return code;
}
