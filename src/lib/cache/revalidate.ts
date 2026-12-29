import "server-only";

import { revalidatePath, revalidateTag } from "next/cache";

/**
 * Cache tags + targeted revalidation helpers.
 * Catalog reads (Phase 4) use these tags with unstable_cache; mutations in
 * the admin feature call the matching helper after writing.
 */
export const CACHE_TAGS = {
  products: "products",
  productBySlug: (slug: string) => `product:${slug}`,
  productById: (id: string) => `product-id:${id}`,
  paymentConfig: "payment-config",
  categories: "categories",
} as const;

export function revalidateProductCatalog(slug?: string, id?: string): void {
  revalidateTag(CACHE_TAGS.products, "max");
  if (slug) revalidateTag(CACHE_TAGS.productBySlug(slug), "max");
  if (id) revalidateTag(CACHE_TAGS.productById(id), "max");
  revalidatePath("/shop");
  if (slug && id) revalidatePath(`/product/${id}/${slug}`);
}

export function revalidatePaymentConfig(): void {
  revalidateTag(CACHE_TAGS.paymentConfig, "max");
}
