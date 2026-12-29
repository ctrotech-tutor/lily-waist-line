/**
 * Pure order-totals computation (framework-free, unit-tested).
 * Legacy semantics preserved: flat $10 shipping, no tax; coupon types
 * PERCENT / FIXED / FREE_SHIP layer on top (schema since Phase 1).
 * Money is rounded to cents at every step (dollars as numbers here;
 * cents integers are used for the expected-total integrity check).
 */
export const FLAT_SHIPPING_AMOUNT = 10.0;

export type CouponType = "PERCENT" | "FIXED" | "FREE_SHIP";

export interface CouponLike {
  code: string;
  type: CouponType;
  value: number;
  minSubtotal: number;
  maxDiscount: number | null;
  expiresAt: Date | string | null;
  usageLimit: number | null;
  usedCount: number;
  active: boolean;
}

export interface CouponEligibility {
  eligible: boolean;
  reason?: string;
}

export function checkCouponEligibility(
  coupon: CouponLike,
  subtotal: number,
  now: Date = new Date(),
): CouponEligibility {
  if (!coupon.active) return { eligible: false, reason: "This code is no longer active." };
  if (coupon.expiresAt) {
    const expiresAt =
      coupon.expiresAt instanceof Date ? coupon.expiresAt : new Date(coupon.expiresAt);
    if (expiresAt.getTime() <= now.getTime()) {
      return { eligible: false, reason: "This code has expired." };
    }
  }
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
    return { eligible: false, reason: "This code has reached its usage limit." };
  }
  if (subtotal < coupon.minSubtotal) {
    return {
      eligible: false,
      reason: `This code needs a subtotal of $${coupon.minSubtotal.toFixed(2)} or more.`,
    };
  }
  return { eligible: true };
}

export interface CouponDiscount {
  discountAmount: number;
  freeShipping: boolean;
}

export function computeCouponDiscount(subtotal: number, coupon: CouponLike): CouponDiscount {
  if (coupon.type === "FREE_SHIP") {
    return { discountAmount: 0, freeShipping: true };
  }
  if (coupon.type === "PERCENT") {
    let discount = (subtotal * coupon.value) / 100;
    if (coupon.maxDiscount !== null) discount = Math.min(discount, coupon.maxDiscount);
    return { discountAmount: roundMoney(discount), freeShipping: false };
  }
  // FIXED
  return { discountAmount: roundMoney(Math.min(coupon.value, subtotal)), freeShipping: false };
}

export interface OrderLineInput {
  unitPrice: number;
  quantity: number;
}

export interface OrderTotals {
  subtotal: number;
  discountAmount: number;
  bundleDiscountAmount: number;
  loyaltyDiscountAmount: number;
  shippingFee: number;
  taxAmount: number;
  total: number;
}

export function roundMoney(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

export interface OrderTotalsExtras {
  /** Set-completion savings from bundles (already computed by caller). */
  bundleDiscountAmount?: number;
  /** Loyalty points value applied (already capped by the caller). */
  loyaltyDiscountAmount?: number;
}

/**
 * Order of discounts: coupon is computed on the full subtotal (legacy
 * semantics, preserved when extras are zero); the bundle discount is
 * clamped to the subtotal; loyalty points apply last against whatever
 * merchandise total remains and never cover shipping.
 */
export function computeOrderTotals(
  items: readonly OrderLineInput[],
  coupon: CouponLike | null = null,
  extras: OrderTotalsExtras = {},
): OrderTotals {
  const subtotal = roundMoney(
    items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
  );

  let discountAmount = 0;
  let shippingFee = FLAT_SHIPPING_AMOUNT;

  if (coupon) {
    const discount = computeCouponDiscount(subtotal, coupon);
    discountAmount = discount.discountAmount;
    if (discount.freeShipping) shippingFee = 0;
  }

  const bundleDiscountAmount = roundMoney(
    Math.min(Math.max(0, extras.bundleDiscountAmount ?? 0), subtotal),
  );
  const afterBundleAndCoupon = Math.max(0, subtotal - bundleDiscountAmount - discountAmount);
  const loyaltyDiscountAmount = roundMoney(
    Math.min(Math.max(0, extras.loyaltyDiscountAmount ?? 0), afterBundleAndCoupon),
  );

  const taxAmount = 0;
  const total = roundMoney(afterBundleAndCoupon - loyaltyDiscountAmount + shippingFee + taxAmount);

  return {
    subtotal,
    discountAmount,
    bundleDiscountAmount,
    loyaltyDiscountAmount,
    shippingFee,
    taxAmount,
    total,
  };
}

/** Integer cents for the client↔server expected-total integrity check. */
export function toCents(amount: number): number {
  return Math.round(amount * 100);
}

/** Shared order number formatting - single source of truth (legacy). */
export function formatOrderNumber(id: string, year?: number | Date): string {
  const y = year instanceof Date ? year.getFullYear() : (year ?? new Date().getFullYear());
  return `LWL-${y}-${id.slice(-6).toUpperCase()}`;
}
