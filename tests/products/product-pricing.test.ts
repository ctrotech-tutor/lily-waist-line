import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  getAvailableProductPriceRange,
  getDiscountPercent,
  getStockState,
  sortIdsByEffectivePrice,
} from "../../src/features/catalog/pricing.ts";

describe("displayed product price range", () => {
  it("uses effective prices from in-stock variants and falls back to base price for null overrides", () => {
    assert.deepEqual(getAvailableProductPriceRange(100, [
      { price: 10, stockQuantity: 0 },
      { price: 85, stockQuantity: 2 },
      { price: null, stockQuantity: 1 },
      { price: 120, stockQuantity: 1 },
    ]), { minPrice: 85, maxPrice: 120 });
  });

  it("uses the base price when no variant is in stock", () => {
    assert.deepEqual(getAvailableProductPriceRange(100, [
      { price: 75, stockQuantity: 0 },
      { price: null, stockQuantity: 0 },
    ]), { minPrice: 100, maxPrice: 100 });
  });

  it("preserves a zero-priced in-stock variant", () => {
    assert.deepEqual(getAvailableProductPriceRange(100, [
      { price: 0, stockQuantity: 1 },
      { price: null, stockQuantity: 1 },
    ]), { minPrice: 0, maxPrice: 100 });
  });
});

describe("sortIdsByEffectivePrice", () => {
  const rows = [
    {
      id: "b",
      basePrice: 100,
      createdAt: "2026-01-02T00:00:00Z",
      variants: [{ price: 50, stockQuantity: 3 }],
    },
    {
      id: "a",
      basePrice: 40,
      createdAt: "2026-01-01T00:00:00Z",
      variants: [{ price: null, stockQuantity: 0 }],
    },
    {
      id: "c",
      basePrice: 100,
      createdAt: "2026-01-03T00:00:00Z",
      variants: [{ price: 50, stockQuantity: 1 }],
    },
  ];

  it("sorts ascending by in-stock minimum with base-price fallback, newest breaking ties", () => {
    // a displays 40 (fallback), c displays 50 (newer), b displays 50 (older)
    assert.deepEqual(sortIdsByEffectivePrice(rows, "asc"), ["a", "c", "b"]);
  });

  it("sorts descending with the same tie-breaking", () => {
    assert.deepEqual(sortIdsByEffectivePrice(rows, "desc"), ["c", "b", "a"]);
  });
});

describe("getDiscountPercent / getStockState", () => {
  it("computes whole-percent discounts only against higher compare-at prices", () => {
    assert.equal(getDiscountPercent(40, 50), 20);
    assert.equal(getDiscountPercent(50, 50), null);
    assert.equal(getDiscountPercent(60, 50), null);
    assert.equal(getDiscountPercent(40, null), null);
  });

  it("classifies stock states like the legacy storefront", () => {
    assert.equal(getStockState([{ stockQuantity: 0 }]), "out-of-stock");
    assert.equal(getStockState([{ stockQuantity: 3 }, { stockQuantity: 20 }]), "low-stock");
    assert.equal(getStockState([{ stockQuantity: 20 }]), "in-stock");
  });
});
