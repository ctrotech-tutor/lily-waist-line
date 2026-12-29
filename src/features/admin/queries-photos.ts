import "server-only";

import prisma from "@/lib/db/prisma";

type Row = Record<string, unknown>;

export interface AdminPhotoListItem {
  id: string;
  imageUrl: string;
  caption: string | null;
  authorName: string;
  customerEmail: string | null;
  productName: string;
  productId: string;
  productSlug: string;
  isPublished: boolean;
  createdAt: string;
}

function iso(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  return value === null || value === undefined ? "" : String(value);
}

/** All customer photos, pending review first, for moderation. */
export async function getAdminPhotos(): Promise<AdminPhotoListItem[]> {
  const rows = (await prisma.customerPhoto.findMany({
    include: {
      product: { select: { name: true, slug: true } },
      user: { select: { email: true } },
    },
    orderBy: [{ isPublished: "asc" }, { createdAt: "desc" }],
    take: 200,
  })) as unknown as Row[];

  return rows.map((row) => {
    const product = (row.product as Row | null) ?? {};
    const user = (row.user as Row | null) ?? null;
    return {
      id: String(row.id),
      imageUrl: String(row.imageUrl ?? ""),
      caption: (row.caption as string | null) ?? null,
      authorName: String(row.authorName ?? "Customer"),
      customerEmail: user ? String(user.email ?? "") : null,
      productName: String(product.name ?? "Product"),
      productId: String(row.productId ?? ""),
      productSlug: String(product.slug ?? ""),
      isPublished: Boolean(row.isPublished),
      createdAt: iso(row.createdAt),
    };
  });
}
