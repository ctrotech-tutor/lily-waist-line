import "server-only";

import prisma from "@/lib/db/prisma";

type Row = Record<string, unknown>;

export interface CustomerPhotoSummary {
  id: string;
  imageUrl: string;
  caption: string | null;
  authorName: string;
  productId: string;
  productName: string;
  productSlug: string;
  createdAt: string;
}

function iso(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  return value === null || value === undefined ? "" : String(value);
}

function mapPhoto(row: Row): CustomerPhotoSummary {
  const product = (row.product as Row | undefined) ?? {};
  return {
    id: String(row.id),
    imageUrl: String(row.imageUrl ?? ""),
    caption: (row.caption as string | null) ?? null,
    authorName: String(row.authorName ?? "Customer"),
    productId: String(row.productId ?? ""),
    productName: String(product.name ?? ""),
    productSlug: String(product.slug ?? ""),
    createdAt: iso(row.createdAt),
  };
}

const PHOTO_SELECT = {
  id: true,
  imageUrl: true,
  caption: true,
  authorName: true,
  productId: true,
  createdAt: true,
  product: { select: { name: true, slug: true } },
} as const;

/** Published customer photos, optionally for one product. Fail-soft []. */
export async function getPublishedPhotos(
  productId?: string,
  take = 48,
): Promise<CustomerPhotoSummary[]> {
  try {
    const rows = (await prisma.customerPhoto.findMany({
      where: { isPublished: true, ...(productId ? { productId } : {}) },
      select: PHOTO_SELECT,
      orderBy: { createdAt: "desc" },
      take,
    })) as unknown as Row[];
    return rows.map(mapPhoto);
  } catch {
    return [];
  }
}
