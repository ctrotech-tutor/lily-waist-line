import "server-only";

import { moneyToNumber } from "@/features/catalog/pricing";
import prisma from "@/lib/db/prisma";

type Row = Record<string, unknown>;

function iso(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  return value instanceof Date ? value.toISOString() : String(value);
}

export type AdminStockFilter = "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK";

export interface AdminProductListItem {
  id: string;
  name: string;
  slug: string;
  status: string;
  basePrice: number;
  compareAtPrice: number | null;
  variantCount: number;
  totalStock: number;
  orderItemCount: number;
  mainImageUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminProductsResult {
  products: AdminProductListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface AdminProductsFilters {
  q?: string;
  status?: string;
  stockFilter?: AdminStockFilter;
  page: number;
  pageSize: number;
}

/** Paginated admin product list with search/status/stock filters. */
export async function getAdminProducts(
  filters: AdminProductsFilters,
): Promise<AdminProductsResult> {
  const where: Row = { deletedAt: null };
  if (filters.status) where.status = filters.status;
  if (filters.q) {
    where.OR = [
      { name: { contains: filters.q, mode: "insensitive" } },
      { slug: { contains: filters.q, mode: "insensitive" } },
    ];
  }

  const rows = (await prisma.product.findMany({
    where: where as never,
    include: {
      variants: { where: { deletedAt: null }, select: { stockQuantity: true } },
      images: {
        where: { imageType: "main" },
        orderBy: { sortOrder: "asc" },
        take: 1,
        select: { url: true },
      },
      _count: { select: { orderItems: true } },
    },
    orderBy: { createdAt: "desc" },
  })) as unknown as Row[];

  const summaries: AdminProductListItem[] = rows.map((row) => {
    const variants = (row.variants as Row[] | undefined) ?? [];
    const images = (row.images as Row[] | undefined) ?? [];
    return {
      id: String(row.id),
      name: String(row.name),
      slug: String(row.slug),
      status: String(row.status),
      basePrice: moneyToNumber(row.basePrice),
      compareAtPrice:
        row.compareAtPrice === null || row.compareAtPrice === undefined
          ? null
          : moneyToNumber(row.compareAtPrice),
      variantCount: variants.length,
      totalStock: variants.reduce((sum, v) => sum + Number(v.stockQuantity ?? 0), 0),
      orderItemCount: Number(((row._count as Row | undefined)?.orderItems as number | undefined) ?? 0),
      mainImageUrl: (images[0]?.url as string | undefined) ?? null,
      createdAt: iso(row.createdAt) ?? "",
      updatedAt: iso(row.updatedAt) ?? "",
    };
  });

  const filtered =
    filters.stockFilter === undefined
      ? summaries
      : summaries.filter((product) => {
          if (filters.stockFilter === "OUT_OF_STOCK") return product.totalStock === 0;
          if (filters.stockFilter === "LOW_STOCK")
            return product.totalStock > 0 && product.totalStock <= 5;
          return product.totalStock > 5;
        });

  const total = filtered.length;
  const start = (filters.page - 1) * filters.pageSize;
  return {
    products: filtered.slice(start, start + filters.pageSize),
    total,
    page: filters.page,
    pageSize: filters.pageSize,
    totalPages: Math.max(1, Math.ceil(total / filters.pageSize)),
  };
}

export interface AdminProductVariant {
  id: string;
  size: string;
  compressionLevel: string;
  color: string | null;
  sku: string;
  price: number | null;
  stockQuantity: number;
  lowStockThreshold: number;
}

export interface AdminProductImage {
  id: string;
  url: string;
  storagePath: string;
  imageType: string;
  variantId: string | null;
  sortOrder: number;
}

export interface AdminProductDetail {
  id: string;
  name: string;
  slug: string;
  shortDescription: string;
  description: string;
  basePrice: number;
  compareAtPrice: number | null;
  status: string;
  variants: AdminProductVariant[];
  images: AdminProductImage[];
  totalStock: number;
}

/** Full product for the edit form (null when missing/soft-deleted). */
export async function getAdminProductById(
  productId: string,
): Promise<AdminProductDetail | null> {
  const row = (await prisma.product.findUnique({
    where: { id: productId },
    include: {
      variants: {
        where: { deletedAt: null },
        orderBy: [{ size: "asc" }, { compressionLevel: "asc" }],
      },
      images: { orderBy: [{ imageType: "asc" }, { sortOrder: "asc" }] },
    },
  })) as unknown as Row | null;
  if (!row || row.deletedAt) return null;

  const variants = ((row.variants as Row[] | undefined) ?? []).map((v) => ({
    id: String(v.id),
    size: String(v.size),
    compressionLevel: String(v.compressionLevel),
    color: (v.color as string | null) ?? null,
    sku: String(v.sku),
    price:
      v.price === null || v.price === undefined ? null : moneyToNumber(v.price),
    stockQuantity: Number(v.stockQuantity ?? 0),
    lowStockThreshold: Number(v.lowStockThreshold ?? 5),
  }));

  return {
    id: String(row.id),
    name: String(row.name),
    slug: String(row.slug),
    shortDescription: String(row.shortDescription ?? ""),
    description: String(row.description ?? ""),
    basePrice: moneyToNumber(row.basePrice),
    compareAtPrice:
      row.compareAtPrice === null || row.compareAtPrice === undefined
        ? null
        : moneyToNumber(row.compareAtPrice),
    status: String(row.status),
    variants,
    images: ((row.images as Row[] | undefined) ?? []).map((img) => ({
      id: String(img.id),
      url: String(img.url),
      storagePath: String(img.storagePath),
      imageType: String(img.imageType),
      variantId: (img.variantId as string | null) ?? null,
      sortOrder: Number(img.sortOrder ?? 0),
    })),
    totalStock: variants.reduce((sum, v) => sum + v.stockQuantity, 0),
  };
}
