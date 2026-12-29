/**
 * Pure catalog pricing/stock helpers (framework-free, unit-tested).
 * Ported from legacy lib/services/product-pricing.ts - same semantics:
 * displayed price = min/max effective price among IN-STOCK variants,
 * falling back to the product base price when nothing is in stock.
 */

export interface VariantPriceInput {
  price: number | null;
  stockQuantity: number;
}

export interface ProductPriceRange {
  minPrice: number;
  maxPrice: number;
}

/** Coerce a Prisma Decimal / string / number into a plain number. */
export function moneyToNumber(value: unknown): number {
  if (typeof value === "number") return value;
  if (value === null || value === undefined) return 0;
  const parsed = Number(String(value));
  return Number.isFinite(parsed) ? parsed : 0;
}

/** Effective price of one variant (override ?? product base). */
export function getEffectivePrice(variantPrice: number | null, basePrice: number): number {
  return variantPrice ?? basePrice;
}

/**
 * Price range shown on product cards: min/max effective price among
 * in-stock variants, falling back to base price when none are in stock.
 */
export function getAvailableProductPriceRange(
  basePrice: number,
  variants: readonly VariantPriceInput[],
): ProductPriceRange {
  let minPrice = Number.POSITIVE_INFINITY;
  let maxPrice = Number.NEGATIVE_INFINITY;

  for (const variant of variants) {
    if (variant.stockQuantity <= 0) continue;
    const effectivePrice = variant.price ?? basePrice;
    minPrice = Math.min(minPrice, effectivePrice);
    maxPrice = Math.max(maxPrice, effectivePrice);
  }

  if (minPrice === Number.POSITIVE_INFINITY) {
    return { minPrice: basePrice, maxPrice: basePrice };
  }
  return { minPrice, maxPrice };
}

/** Whole-percent discount vs compare-at price, or null when not applicable. */
export function getDiscountPercent(price: number, compareAtPrice: number | null): number | null {
  if (!compareAtPrice || compareAtPrice <= price || price < 0) return null;
  return Math.round(((compareAtPrice - price) / compareAtPrice) * 100);
}

export type StockState = "in-stock" | "low-stock" | "out-of-stock";

/**
 * Aggregate stock state. Mirrors legacy calculateStockState:
 * out when total is 0; low when any variant has 1..threshold units.
 */
export function getStockState(
  variants: readonly { stockQuantity: number }[],
  lowStockThreshold = 5,
): StockState {
  const total = variants.reduce((sum, v) => sum + Math.max(0, v.stockQuantity), 0);
  if (total <= 0) return "out-of-stock";
  if (variants.some((v) => v.stockQuantity > 0 && v.stockQuantity <= lowStockThreshold)) {
    return "low-stock";
  }
  return "in-stock";
}

export interface PriceSortRow {
  id: string;
  basePrice: number;
  createdAt: string | Date;
  variants: readonly VariantPriceInput[];
}

/**
 * Order product ids by effective (card-displayed) price - the same
 * semantics as the legacy SQL sort: in-stock variant minimum, base-price
 * fallback, then newest, then id ascending for stability.
 */
export function sortIdsByEffectivePrice(
  rows: readonly PriceSortRow[],
  direction: "asc" | "desc",
): string[] {
  const toTime = (value: string | Date) =>
    value instanceof Date ? value.getTime() : new Date(value).getTime();

  return [...rows]
    .map((row) => ({
      id: row.id,
      displayPrice: getAvailableProductPriceRange(row.basePrice, row.variants).minPrice,
      createdAt: toTime(row.createdAt),
    }))
    .sort((a, b) => {
      const byPrice =
        direction === "asc" ? a.displayPrice - b.displayPrice : b.displayPrice - a.displayPrice;
      if (byPrice !== 0) return byPrice;
      if (b.createdAt !== a.createdAt) return b.createdAt - a.createdAt;
      return a.id.localeCompare(b.id);
    })
    .map((row) => row.id);
}

/** Locale currency formatting for storefront prices. */
export function formatPrice(amount: number, currency = "USD"): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
  }).format(amount);
}
