import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  checkCouponEligibility,
  computeCouponDiscount,
  computeOrderTotals,
  formatOrderNumber,
  toCents,
  type CouponLike,
} from "../../src/features/checkout/totals.ts";

function coupon(partial: Partial<CouponLike> = {}): CouponLike {
  return {
    code: "TEST10",
    type: "PERCENT",
    value: 10,
    minSubtotal: 0,
    maxDiscount: null,
    expiresAt: null,
    usageLimit: null,
    usedCount: 0,
    active: true,
    ...partial,
  };
}

describe("computeOrderTotals", () => {
  it("applies flat $10 shipping and zero tax (legacy semantics)", () => {
    const totals = computeOrderTotals([{ unitPrice: 25, quantity: 2 }]);
    assert.deepEqual(totals, {
      subtotal: 50,
      discountAmount: 0,
      bundleDiscountAmount: 0,
      loyaltyDiscountAmount: 0,
      shippingFee: 10,
      taxAmount: 0,
      total: 60,
    });
  });

  it("percent coupon respects maxDiscount cap", () => {
    const totals = computeOrderTotals(
      [{ unitPrice: 200, quantity: 1 }],
      coupon({ value: 50, maxDiscount: 30 }),
    );
    assert.equal(totals.discountAmount, 30);
    assert.equal(totals.total, 200 - 30 + 10);
  });

  it("fixed coupon never exceeds subtotal", () => {
    const totals = computeOrderTotals(
      [{ unitPrice: 20, quantity: 1 }],
      coupon({ type: "FIXED", value: 999 }),
    );
    assert.equal(totals.discountAmount, 20);
    assert.equal(totals.total, 10);
  });

  it("FREE_SHIP zeroes shipping without discounting goods", () => {
    const totals = computeOrderTotals(
      [{ unitPrice: 45, quantity: 1 }],
      coupon({ type: "FREE_SHIP", value: 0 }),
    );
    assert.equal(totals.discountAmount, 0);
    assert.equal(totals.shippingFee, 0);
    assert.equal(totals.total, 45);
  });
});

describe("checkCouponEligibility", () => {
  const now = new Date("2026-12-28T12:00:00Z");

  it("accepts a healthy coupon", () => {
    assert.equal(checkCouponEligibility(coupon(), 100, now).eligible, true);
  });

  it("rejects inactive, expired, exhausted, and below-minimum coupons", () => {
    assert.equal(checkCouponEligibility(coupon({ active: false }), 100, now).eligible, false);
    assert.equal(
      checkCouponEligibility(coupon({ expiresAt: "2026-12-01T00:00:00Z" }), 100, now).eligible,
      false,
    );
    assert.equal(
      checkCouponEligibility(coupon({ usageLimit: 5, usedCount: 5 }), 100, now).eligible,
      false,
    );
    assert.equal(
      checkCouponEligibility(coupon({ minSubtotal: 150 }), 100, now).eligible,
      false,
    );
  });
});

describe("money helpers", () => {
  it("converts to integer cents for the expected-total check", () => {
    assert.equal(toCents(59.99), 5999);
    assert.equal(toCents(60), 6000);
  });

  it("formats order numbers like legacy (LWL-year-last6)", () => {
    assert.equal(
      formatOrderNumber("123e4567-e89b-12d3-a456-426614174000", 2026),
      "LWL-2026-174000",
    );
  });

  it("free-ship discount helper reports freeShipping", () => {
    const discount = computeCouponDiscount(80, coupon({ type: "FREE_SHIP", value: 0 }));
    assert.deepEqual(discount, { discountAmount: 0, freeShipping: true });
  });
});
