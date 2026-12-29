import { roundMoney } from "@/features/checkout/totals";

/**
 * Bundle ("complete the set") discount math. Pure + unit-tested.
 *
 * A bundle is a set of products. The cart earns the bundle discount once
 * per complete set: sets = the smallest quantity of any member product
 * in the cart. Each set discounts `discountPercent` of one unit of every
 * member (cheapest line wins when a product has several variants in the
 * cart). Overlapping bundles each apply; totals stay deterministic.
 */

export interface BundleLineInput {
  productId: string;
  unitPrice: number;
  quantity: number;
}

export interface BundleLike {
  id: string;
  name: string;
  discountPercent: number;
  productIds: readonly string[];
}

export interface AppliedBundle {
  bundleId: string;
  name: string;
  sets: number;
  discountAmount: number;
}

export interface BundleDiscountResult {
  totalDiscount: number;
  applied: AppliedBundle[];
}

export function computeBundleDiscounts(
  lines: readonly BundleLineInput[],
  bundles: readonly BundleLike[],
): BundleDiscountResult {
  const quantityByProduct = new Map<string, number>();
  const minPriceByProduct = new Map<string, number>();
  for (const line of lines) {
    quantityByProduct.set(
      line.productId,
      (quantityByProduct.get(line.productId) ?? 0) + Math.max(0, Math.floor(line.quantity)),
    );
    const current = minPriceByProduct.get(line.productId);
    if (current === undefined || line.unitPrice < current) {
      minPriceByProduct.set(line.productId, line.unitPrice);
    }
  }

  const applied: AppliedBundle[] = [];
  let total = 0;

  for (const bundle of bundles) {
    const productIds = bundle.productIds.filter(Boolean);
    if (productIds.length === 0) continue;
    const percent = Math.min(90, Math.max(0, bundle.discountPercent));
    if (percent <= 0) continue;

    let sets = Number.POSITIVE_INFINITY;
    let perSetSubtotal = 0;
    for (const productId of productIds) {
      const qty = quantityByProduct.get(productId) ?? 0;
      sets = Math.min(sets, qty);
      perSetSubtotal += minPriceByProduct.get(productId) ?? 0;
    }
    if (!Number.isFinite(sets) || sets <= 0) continue;

    const discountAmount = roundMoney((roundMoney(perSetSubtotal * percent / 100)) * sets);
    if (discountAmount <= 0) continue;
    applied.push({ bundleId: bundle.id, name: bundle.name, sets, discountAmount });
    total += discountAmount;
  }

  return { totalDiscount: roundMoney(total), applied };
}
