import "server-only";

import prisma from "@/lib/db/prisma";
import { moneyToNumber } from "@/features/catalog/pricing";
import {
  computeBundleDiscounts,
  type BundleDiscountResult,
} from "@/features/bundles/pricing";

/** Total units in the user's cart (header badge). 0 when signed out. */
export async function getCartCount(userId: string | null | undefined): Promise<number> {
  if (!userId) return 0;
  const count = (await prisma.cartItem.count({
    where: { userId },
  })) as unknown as number;
  return Number(count ?? 0);
}

export interface CartItemSummary {
  id: string;
  variantId: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  product: {
    id: string;
    name: string;
    slug: string;
    imageUrl: string | null;
  };
  variant: {
    size: string;
    compressionLevel: string;
    color: string | null;
    sku: string;
    stockQuantity: number;
    lowStockThreshold: number;
  };
}

export interface CartDetails {
  items: CartItemSummary[];
  subtotal: number;
  itemCount: number;
  /** Set-completion savings when every bundle piece is in the cart. */
  bundleDiscount: BundleDiscountResult;
}

type Row = Record<string, unknown>;

function mapCartItem(row: Row): CartItemSummary {
  const variant = (row.variant as Row) ?? {};
  const product = (variant.product as Row | undefined) ?? {};
  const basePrice = moneyToNumber(product.basePrice);
  const unitPrice =
    variant.price === null || variant.price === undefined
      ? basePrice
      : moneyToNumber(variant.price);
  const quantity = Number(row.quantity ?? 0);

  const images = (product.images as Row[] | undefined) ?? [];
  const sortedImages = [...images].sort(
    (a, b) => Number(Boolean(b.isDefault)) - Number(Boolean(a.isDefault)),
  );

  return {
    id: String(row.id),
    variantId: String(row.variantId),
    quantity,
    unitPrice,
    lineTotal: Math.round(unitPrice * quantity * 100) / 100,
    product: {
      id: String(product.id ?? ""),
      name: String(product.name ?? ""),
      slug: String(product.slug ?? ""),
      imageUrl: (sortedImages[0]?.url as string | undefined) ?? null,
    },
    variant: {
      size: String(variant.size ?? ""),
      compressionLevel: String(variant.compressionLevel ?? ""),
      color: (variant.color as string | null) ?? null,
      sku: String(variant.sku ?? ""),
      stockQuantity: Number(variant.stockQuantity ?? 0),
      lowStockThreshold: Number(variant.lowStockThreshold ?? 5),
    },
  };
}

/** Detailed cart lines for /cart and /checkout (server-recomputed prices). */
export async function getCartDetails(userId: string): Promise<CartDetails> {
  const rows = (await prisma.cartItem.findMany({
    where: { userId },
    include: {
      variant: {
        include: {
          product: {
            include: {
              images: {
                where: { deletedAt: null },
                orderBy: [{ isDefault: "desc" }, { sortOrder: "asc" }],
                take: 1,
              },
            },
          },
        },
      },
    },
    orderBy: { createdAt: "asc" },
  })) as unknown as Row[];

  const items = rows.map(mapCartItem);

  // Bundle savings are computed from the same live prices; any failure
  // (e.g. pre-migration database) degrades to no discount, never an error.
  let bundleDiscount: BundleDiscountResult = { totalDiscount: 0, applied: [] };
  try {
    const bundleRows = (await prisma.bundle.findMany({
      where: { isActive: true },
      include: { products: { select: { productId: true } } },
    })) as unknown as Array<{
      id: string;
      name: string;
      discountPercent: number;
      products: Array<{ productId: string }>;
    }>;
    bundleDiscount = computeBundleDiscounts(
      items.map((item) => ({
        productId: item.product.id,
        unitPrice: item.unitPrice,
        quantity: item.quantity,
      })),
      bundleRows.map((bundle) => ({
        id: bundle.id,
        name: bundle.name,
        discountPercent: bundle.discountPercent,
        productIds: bundle.products.map((link) => link.productId),
      })),
    );
  } catch {
    bundleDiscount = { totalDiscount: 0, applied: [] };
  }

  return {
    items,
    subtotal: Math.round(items.reduce((sum, item) => sum + item.lineTotal, 0) * 100) / 100,
    itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
    bundleDiscount,
  };
}
