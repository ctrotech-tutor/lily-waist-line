import "server-only";

import { unstable_cache } from "next/cache";

import { CACHE_TAGS } from "@/lib/cache/revalidate";
import prisma from "@/lib/db/prisma";

import { sortSizes, type CatalogFilters } from "./filters";
import {
  getAvailableProductPriceRange,
  moneyToNumber,
  sortIdsByEffectivePrice,
} from "./pricing";
import type {
  CatalogFacets,
  CatalogResult,
  ProductDetail,
  ProductImageSummary,
  ProductSummary,
  ProductVariantSummary,
} from "./types";

/**
 * Catalog read model.
 *
 * - Public catalog reads are cached with `unstable_cache` (tag: products,
 *   5-min revalidate) - admin mutations revalidate via lib/cache helpers.
 * - Wishlist reads are per-user and deliberately UNCACHED.
 * - Rows are mapped to plain serializable summaries at this boundary
 *   (Decimal → number, Date → ISO string) so components never touch Prisma.
 */

type Row = Record<string, unknown>;

function mapVariant(row: Row): ProductVariantSummary {
  return {
    id: String(row.id),
    size: String(row.size),
    compressionLevel: String(row.compressionLevel),
    color: (row.color as string | null) ?? null,
    sku: String(row.sku),
    price: row.price === null || row.price === undefined ? null : moneyToNumber(row.price),
    stockQuantity: Number(row.stockQuantity ?? 0),
    lowStockThreshold: Number(row.lowStockThreshold ?? 5),
    position: Number(row.position ?? 0),
  };
}

function mapImage(row: Row): ProductImageSummary {
  return {
    id: String(row.id),
    url: String(row.url),
    altText: (row.altText as string | null) ?? null,
    imageType: String(row.imageType ?? "gallery"),
    variantId: (row.variantId as string | null) ?? null,
    isDefault: Boolean(row.isDefault),
    sortOrder: Number(row.sortOrder ?? 0),
  };
}

function mapProduct(row: Row, includeDescription = false): ProductSummary {
  const variants = ((row.variants as Row[] | undefined) ?? []).map(mapVariant);
  const images = ((row.images as Row[] | undefined) ?? []).map(mapImage);
  const basePrice = moneyToNumber(row.basePrice);
  const { minPrice, maxPrice } = getAvailableProductPriceRange(basePrice, variants);
  const totalStock = variants.reduce((sum, v) => sum + Math.max(0, v.stockQuantity), 0);
  const sortedImages = [...images].sort(
    (a, b) => Number(b.isDefault) - Number(a.isDefault) || a.sortOrder - b.sortOrder,
  );

  const summary: ProductSummary = {
    id: String(row.id),
    name: String(row.name),
    slug: String(row.slug),
    shortDescription: String(row.shortDescription ?? ""),
    basePrice,
    compareAtPrice:
      row.compareAtPrice === null || row.compareAtPrice === undefined
        ? null
        : moneyToNumber(row.compareAtPrice),
    currency: String(row.currency ?? "USD"),
    createdAt:
      row.createdAt instanceof Date ? row.createdAt.toISOString() : String(row.createdAt),
    images: sortedImages,
    variants,
    minPrice,
    maxPrice,
    totalStock,
    defaultImageUrl: sortedImages[0]?.url ?? null,
    ratingAverage: null,
    ratingCount: 0,
  };

  if (includeDescription) {
    (summary as ProductDetail).description = String(row.description ?? "");
    (summary as ProductDetail).status = String(row.status ?? "");
  }
  return summary;
}

async function attachReviewRatings<T extends ProductSummary>(products: T[]): Promise<T[]> {
  if (products.length === 0) return products;
  try {
    const rows = (await prisma.review.groupBy({
      by: ["productId"],
      where: {
        productId: { in: products.map((row) => row.id) },
        isPublished: true,
      },
      _avg: { rating: true },
      _count: { rating: true },
    })) as unknown as Array<{
      productId: string;
      _avg: { rating: number | null };
      _count: { rating: number };
    }>;
    const byId = new Map(rows.map((row) => [row.productId, row]));
    for (const product of products) {
      const match = byId.get(product.id);
      if (match) {
        product.ratingCount = Number(match._count.rating ?? 0);
        product.ratingAverage =
          match._avg.rating === null
            ? null
            : Math.round(Number(match._avg.rating) * 10) / 10;
      }
    }
  } catch (error) {
    console.error("[catalog] review ratings query failed:", error);
  }
  return products;
}

const PRODUCT_INCLUDE = {
  variants: {
    where: { deletedAt: null },
    orderBy: [{ position: "asc" as const }, { createdAt: "asc" as const }],
  },
  images: {
    where: { deletedAt: null },
    orderBy: [{ isDefault: "desc" as const }, { sortOrder: "asc" as const }],
  },
};

function buildProductWhere(filters: CatalogFilters): Row {
  const where: Row = { status: "ACTIVE", deletedAt: null };

  if (filters.q) {
    where.OR = [
      { name: { contains: filters.q, mode: "insensitive" } },
      { description: { contains: filters.q, mode: "insensitive" } },
      { slug: { contains: filters.q, mode: "insensitive" } },
    ];
  }

  const variantConditions: Row[] = [];
  if (filters.size) variantConditions.push({ size: filters.size.toUpperCase() });
  if (filters.compression)
    variantConditions.push({ compressionLevel: filters.compression.toUpperCase() });
  if (filters.availability === "in-stock") variantConditions.push({ stockQuantity: { gt: 5 } });
  else if (filters.availability === "low-stock")
    variantConditions.push({ stockQuantity: { gt: 0 } }, { stockQuantity: { lte: 5 } });
  else if (filters.availability === "out-of-stock") variantConditions.push({ stockQuantity: 0 });

  if (variantConditions.length > 0) {
    where.variants = { some: { AND: variantConditions } };
  }
  return where;
}

async function fetchCatalogPage(filters: CatalogFilters): Promise<CatalogResult> {
  const where = buildProductWhere(filters);
  const { page, pageSize } = filters;

  let orderedIds: string[] | null = null;
  let total = 0;

  if (filters.sort === "price_asc" || filters.sort === "price_desc") {
    // Effective-price sort (legacy semantics): rank all matches by the
    // card-displayed minimum, then slice the requested page.
    const liteRows = (await prisma.product.findMany({
      where: where as never,
      select: {
        id: true,
        basePrice: true,
        createdAt: true,
        variants: {
          where: { deletedAt: null },
          select: { price: true, stockQuantity: true },
        },
      },
    })) as unknown as Array<{
      id: string;
      basePrice: unknown;
      createdAt: Date | string;
      variants: Array<{ price: unknown; stockQuantity: number }>;
    }>;

    total = liteRows.length;
    orderedIds = sortIdsByEffectivePrice(
      liteRows.map((row) => ({
        id: row.id,
        basePrice: moneyToNumber(row.basePrice),
        createdAt: row.createdAt,
        variants: row.variants.map((v) => ({
          price: v.price === null || v.price === undefined ? null : moneyToNumber(v.price),
          stockQuantity: v.stockQuantity,
        })),
      })),
      filters.sort === "price_desc" ? "desc" : "asc",
    );
  }

  let products: ProductSummary[];

  if (orderedIds) {
    const pageIds = orderedIds.slice((page - 1) * pageSize, page * pageSize);
    if (pageIds.length === 0) {
      products = [];
    } else {
      const rows = (await prisma.product.findMany({
        where: { id: { in: pageIds }, status: "ACTIVE", deletedAt: null } as never,
        include: PRODUCT_INCLUDE,
      })) as unknown as Row[];
      const byId = new Map(rows.map((row) => [String(row.id), row]));
      products = pageIds
        .map((id) => byId.get(id))
        .filter((row): row is Row => Boolean(row))
        .map((row) => mapProduct(row));
    }
  } else {
    const orderBy =
      filters.sort === "newest"
        ? [{ createdAt: "desc" as const }, { id: "asc" as const }]
        : [{ createdAt: "desc" as const }, { id: "asc" as const }];

    const [rows, count] = await Promise.all([
      prisma.product.findMany({
        where: where as never,
        include: PRODUCT_INCLUDE,
        orderBy,
        skip: (page - 1) * pageSize,
        take: pageSize,
      }) as unknown as Promise<Row[]>,
      prisma.product.count({ where: where as never }) as unknown as Promise<number>,
    ]);
    total = count;
    products = rows.map((row) => mapProduct(row));
  }

  const enriched = await attachReviewRatings(products);
  return {
    products: enriched,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

/** Cached catalog listing (tag: products). */
export const getCatalogProducts = unstable_cache(
  async (filters: CatalogFilters): Promise<CatalogResult> => fetchCatalogPage(filters),
  ["catalog-products"],
  { tags: [CACHE_TAGS.products], revalidate: 300 },
);

/** First N products in featured order (homepage). */
export async function getFeaturedProducts(limit = 4): Promise<ProductSummary[]> {
  const result = await getCatalogProducts({
    sort: "featured",
    page: 1,
    pageSize: limit,
  });
  return result.products;
}

async function fetchProductById(id: string): Promise<ProductDetail | null> {
  const row = (await prisma.product.findUnique({
    where: { id },
    include: PRODUCT_INCLUDE,
  })) as unknown as Row | null;

  if (!row || row.deletedAt || row.status !== "ACTIVE") return null;
  const detail = mapProduct(row, true) as ProductDetail;
  await attachReviewRatings([detail]);
  return detail;
}

/** Cached product detail by id (slug canonicalization happens in the page). */
export const getProductById = unstable_cache(
  async (id: string): Promise<ProductDetail | null> => fetchProductById(id),
  ["catalog-product-by-id"],
  { tags: [CACHE_TAGS.products], revalidate: 300 },
);

async function fetchCatalogFacets(): Promise<CatalogFacets> {
  const rows = (await prisma.productVariant.findMany({
    where: {
      deletedAt: null,
      product: { status: "ACTIVE", deletedAt: null },
    } as never,
    select: { size: true, compressionLevel: true, color: true },
  })) as unknown as Array<{ size: string; compressionLevel: string; color: string | null }>;

  const sizes = new Set<string>();
  const compressions = new Set<string>();
  const colors = new Set<string>();
  for (const row of rows) {
    sizes.add(row.size);
    compressions.add(row.compressionLevel);
    if (row.color) colors.add(row.color);
  }

  return {
    sizes: sortSizes([...sizes]),
    compressions: [...compressions].sort(),
    colors: [...colors].sort(),
  };
}

/** Available filter values across the active catalog (cached). */
export const getCatalogFacets = unstable_cache(
  async (): Promise<CatalogFacets> => fetchCatalogFacets(),
  ["catalog-facets"],
  { tags: [CACHE_TAGS.products], revalidate: 300 },
);

// ── Wishlist reads (per-user, uncached) ──────────────────────

/** Product ids on the user's wishlist (for heart states on cards). */
export async function getWishlistProductIds(userId: string): Promise<string[]> {
  const rows = (await prisma.wishlistItem.findMany({
    where: { userId },
    select: { productId: true },
  })) as unknown as Array<{ productId: string }>;
  return rows.map((row) => row.productId);
}

/** Full active product summaries on the user's wishlist, newest first. */
export async function getWishlistProducts(userId: string): Promise<ProductSummary[]> {
  const rows = (await prisma.wishlistItem.findMany({
    where: { userId },
    include: {
      product: {
        include: PRODUCT_INCLUDE,
      },
    },
    orderBy: { createdAt: "desc" },
  })) as unknown as Array<{ product: Row | null }>;

  // Prisma 7 cannot filter a to-one relation with `where` in `include`,
  // so ACTIVE/non-deleted filtering happens here instead.
  const summaries = rows
    .map((row) => row.product)
    .filter(
      (product): product is Row =>
        Boolean(product) && product?.status === "ACTIVE" && product?.deletedAt == null,
    )
    .map((product) => mapProduct(product));
  return attachReviewRatings(summaries);
}
