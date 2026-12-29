import "server-only";

import prisma from "@/lib/db/prisma";

type Row = Record<string, unknown>;

export interface AdminPostListItem {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  coverImageUrl: string | null;
  status: string;
  publishedAt: string | null;
  updatedAt: string;
}

function iso(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  return value === null || value === undefined ? "" : String(value);
}

/** All posts (drafts included), newest updated first, for the admin page. */
export async function getAdminPosts(): Promise<AdminPostListItem[]> {
  const rows = (await prisma.post.findMany({
    select: {
      id: true,
      slug: true,
      title: true,
      excerpt: true,
      body: true,
      coverImageUrl: true,
      status: true,
      publishedAt: true,
      updatedAt: true,
    },
    orderBy: { updatedAt: "desc" },
    take: 200,
  })) as unknown as Row[];

  return rows.map((row) => ({
    id: String(row.id),
    slug: String(row.slug ?? ""),
    title: String(row.title ?? ""),
    excerpt: String(row.excerpt ?? ""),
    body: String(row.body ?? ""),
    coverImageUrl: (row.coverImageUrl as string | null) ?? null,
    status: String(row.status ?? "DRAFT"),
    publishedAt: iso(row.publishedAt) || null,
    updatedAt: iso(row.updatedAt),
  }));
}
