import "server-only";

import prisma from "@/lib/db/prisma";

type Row = Record<string, unknown>;

export interface AdminBundleListItem {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  discountPercent: number;
  isActive: boolean;
  sortOrder: number;
  productIds: string[];
  productNames: string[];
}

/** Every bundle (active or not) with its member products, for the admin page. */
export async function getAdminBundles(): Promise<AdminBundleListItem[]> {
  const rows = (await prisma.bundle.findMany({
    include: {
      products: {
        include: { product: { select: { name: true, status: true } } },
        orderBy: { productId: "asc" },
      },
    },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
  })) as unknown as Row[];

  return rows.map((row) => {
    const links = (row.products as Row[] | undefined) ?? [];
    return {
      id: String(row.id),
      name: String(row.name ?? ""),
      slug: String(row.slug ?? ""),
      description: (row.description as string | null) ?? null,
      discountPercent: Number(row.discountPercent ?? 0),
      isActive: Boolean(row.isActive),
      sortOrder: Number(row.sortOrder ?? 0),
      productIds: links.map((link) => String(link.productId)),
      productNames: links.map((link) => {
        const product = (link.product as Row | undefined) ?? {};
        const suffix = product.status === "ACTIVE" ? "" : " (not live)";
        return `${String(product.name ?? "Product")}${suffix}`;
      }),
    };
  });
}
