import "server-only";

import prisma from "@/lib/db/prisma";

type Row = Record<string, unknown>;

export interface AdminReviewListItem {
  id: string;
  productId: string;
  productName: string;
  productSlug: string;
  authorName: string;
  customerEmail: string | null;
  rating: number;
  title: string | null;
  body: string;
  sizePurchased: string | null;
  verifiedPurchase: boolean;
  isPublished: boolean;
  createdAt: string;
}

export interface AdminReviewsResult {
  reviews: AdminReviewListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

function iso(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  return value === null || value === undefined ? "" : String(value);
}

/** Newest reviews across all products, for moderation. */
export async function getAdminReviews(input: {
  page: number;
  pageSize: number;
}): Promise<AdminReviewsResult> {
  const { page, pageSize } = input;
  const [rows, total] = await Promise.all([
    prisma.review.findMany({
      include: {
        product: { select: { name: true, slug: true } },
        user: { select: { email: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }) as unknown as Promise<Row[]>,
    prisma.review.count() as unknown as Promise<number>,
  ]);

  const reviews = rows.map((row) => {
    const product = (row.product as Row | null) ?? {};
    const user = (row.user as Row | null) ?? null;
    return {
      id: String(row.id),
      productId: String(row.productId),
      productName: String(product.name ?? "Product"),
      productSlug: String(product.slug ?? ""),
      authorName: String(row.authorName ?? "Customer"),
      customerEmail: user ? String(user.email ?? "") : null,
      rating: Number(row.rating ?? 0),
      title: (row.title as string | null) ?? null,
      body: String(row.body ?? ""),
      sizePurchased: (row.sizePurchased as string | null) ?? null,
      verifiedPurchase: Boolean(row.verifiedPurchase),
      isPublished: Boolean(row.isPublished),
      createdAt: iso(row.createdAt),
    };
  });

  return {
    reviews,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}
