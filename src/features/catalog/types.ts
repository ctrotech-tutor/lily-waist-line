/**
 * Catalog domain types shared by queries (server), components (client)
 * and pages. Plain serializable shapes - Decimals become numbers and
 * Dates become ISO strings at the query boundary.
 */
export interface ProductImageSummary {
  id: string;
  url: string;
  altText: string | null;
  imageType: string;
  variantId: string | null;
  isDefault: boolean;
  sortOrder: number;
}

export interface ProductVariantSummary {
  id: string;
  size: string;
  compressionLevel: string;
  color: string | null;
  sku: string;
  price: number | null;
  stockQuantity: number;
  lowStockThreshold: number;
  position: number;
}

export interface ProductSummary {
  id: string;
  name: string;
  slug: string;
  shortDescription: string;
  basePrice: number;
  compareAtPrice: number | null;
  currency: string;
  createdAt: string;
  images: ProductImageSummary[];
  variants: ProductVariantSummary[];
  /** Display range from in-stock variants (see pricing.ts). */
  minPrice: number;
  maxPrice: number;
  totalStock: number;
  defaultImageUrl: string | null;
  /** Published review average (1-5, one decimal) or null when none. */
  ratingAverage: number | null;
  ratingCount: number;
}

export interface ProductDetail extends ProductSummary {
  description: string;
  status: string;
}

export interface CatalogResult {
  products: ProductSummary[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface CatalogFacets {
  sizes: string[];
  compressions: string[];
  colors: string[];
}
