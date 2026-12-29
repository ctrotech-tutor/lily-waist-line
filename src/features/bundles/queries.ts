import "server-only";

import { formatPrice, moneyToNumber } from "@/features/catalog/pricing";
import prisma from "@/lib/db/prisma";

type Row = Record<string, unknown>;

export interface BundleProductSummary {
  id: string;
  name: string;
  slug: string;
  imageUrl: string | null;
  priceLabel: string;
  price: number;
  defaultVariant: {
    id: string;
    label: string;
    stockQuantity: number;
  } | null;
}

export interface BundleSummary {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  discountPercent: number;
  products: BundleProductSummary[];
}

function mapBundle(row: Row): BundleSummary {
  const links = (row.products as Row[] | undefined) ?? [];
  const products: BundleProductSummary[] = [];

  for (const link of links) {
    const product = (link.product as Row | undefined) ?? null;
    if (!product || product.status !== "ACTIVE" || product.deletedAt) continue;

    const basePrice = moneyToNumber(product.basePrice);
    const variants = ((product.variants as Row[] | undefined) ?? []).filter(
      (variant) => !variant.deletedAt,
    );
    const prices = variants.map((variant) =>
      variant.price === null || variant.price === undefined
        ? basePrice
        : moneyToNumber(variant.price),
    );
    const minPrice = prices.length > 0 ? Math.min(...prices) : basePrice;

    const images = (product.images as Row[] | undefined) ?? [];
    const defaultVariantRow =
      variants.find((variant) => Number(variant.stockQuantity) > 0) ?? variants[0] ?? null;

    products.push({
      id: String(product.id),
      name: String(product.name ?? ""),
      slug: String(product.slug ?? ""),
      imageUrl: (images[0]?.url as string | undefined) ?? null,
      priceLabel: formatPrice(minPrice),
      price: minPrice,
      defaultVariant: defaultVariantRow
        ? {
            id: String(defaultVariantRow.id),
            label: `${String(defaultVariantRow.size)} · ${String(defaultVariantRow.compressionLevel)}${
              defaultVariantRow.color ? ` · ${String(defaultVariantRow.color)}` : ""
            }`,
            stockQuantity: Number(defaultVariantRow.stockQuantity ?? 0),
          }
        : null,
    });
  }

  return {
    id: String(row.id),
    name: String(row.name ?? ""),
    slug: String(row.slug ?? ""),
    description: (row.description as string | null) ?? null,
    discountPercent: Number(row.discountPercent ?? 0),
    products,
  };
}

const BUNDLE_INCLUDE = {
  products: {
    include: {
      product: {
        select: {
          id: true,
          name: true,
          slug: true,
          status: true,
          deletedAt: true,
          basePrice: true,
          images: {
            where: { deletedAt: null },
            orderBy: [{ isDefault: "desc" as const }, { sortOrder: "asc" as const }],
            take: 1,
            select: { url: true },
          },
          variants: {
            where: { deletedAt: null },
            orderBy: [{ position: "asc" as const }, { createdAt: "asc" as const }],
            select: {
              id: true,
              size: true,
              compressionLevel: true,
              color: true,
              price: true,
              stockQuantity: true,
              deletedAt: true,
            },
          },
        },
      },
    },
  },
};

/** All active bundles with their purchasable products. Fail-soft []. */
export async function getActiveBundles(): Promise<BundleSummary[]> {
  try {
    const rows = (await prisma.bundle.findMany({
      where: { isActive: true },
      include: BUNDLE_INCLUDE,
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    })) as unknown as Row[];
    return rows.map(mapBundle).filter((bundle) => bundle.products.length > 0);
  } catch {
    return [];
  }
}

/** Active bundles containing a product (product-page "Complete the set"). */
export async function getBundlesForProduct(productId: string): Promise<BundleSummary[]> {
  try {
    const rows = (await prisma.bundle.findMany({
      where: {
        isActive: true,
        products: { some: { productId } },
      },
      include: BUNDLE_INCLUDE,
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    })) as unknown as Row[];
    return rows.map(mapBundle).filter((bundle) => bundle.products.length > 0);
  } catch {
    return [];
  }
}
