import type { MetadataRoute } from "next";

import prisma from "@/lib/db/prisma";
import { getAppUrl } from "@/lib/config/site";
import { GOAL_COLLECTIONS } from "@/features/catalog/collections";
import { ROUTE_BUILDERS, ROUTES } from "@/lib/config/routes";

export const dynamic = "force-dynamic";

/** Static pages + active products (DB failures degrade to static-only). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getAppUrl();

  const staticPaths = [
    ROUTES.HOME,
    ROUTES.SHOP,
    ROUTES.ABOUT,
    ROUTES.CONTACT,
    ROUTES.SHIPPING,
    ROUTES.RETURNS,
    ROUTES.SIZE_GUIDE,
    ROUTES.FAQ,
    ROUTES.COLLECTIONS,
    ROUTES.FIT_FINDER,
    ROUTES.JOURNAL,
    ROUTES.GALLERY,
    ...GOAL_COLLECTIONS.map((collection) => ROUTE_BUILDERS.collection(collection.slug)),
    ROUTES.PRIVACY,
    ROUTES.TERMS,
  ];

  let productEntries: MetadataRoute.Sitemap = [];
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const db = prisma as any;
    const products = await db.product.findMany({
      where: { status: "ACTIVE", deletedAt: null },
      select: { id: true, slug: true, updatedAt: true },
      orderBy: { createdAt: "desc" },
      take: 500,
    });
    productEntries = products.map(
      (product: { id: string; slug: string; updatedAt: Date | string }) => ({
        url: `${base}/product/${product.id}/${product.slug}`,
        lastModified:
          product.updatedAt instanceof Date
            ? product.updatedAt
            : new Date(String(product.updatedAt)),
      }),
    );
  } catch {
    productEntries = [];
  }

  let postEntries: MetadataRoute.Sitemap = [];
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const db = prisma as any;
    const posts = await db.post.findMany({
      where: { status: "PUBLISHED" },
      select: { slug: true, publishedAt: true, updatedAt: true },
      orderBy: { publishedAt: "desc" },
      take: 500,
    });
    postEntries = posts.map(
      (post: { slug: string; publishedAt: Date | string | null; updatedAt: Date | string }) => ({
        url: `${base}/journal/${post.slug}`,
        lastModified:
          post.updatedAt instanceof Date ? post.updatedAt : new Date(String(post.updatedAt)),
      }),
    );
  } catch {
    postEntries = [];
  }

  return [
    ...staticPaths.map((path) => ({
      url: path === "/" ? base : `${base}${path}`,
      lastModified: new Date(),
    })),
    ...productEntries,
    ...postEntries,
  ];
}
