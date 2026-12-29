import "server-only";

import prisma from "@/lib/db/prisma";

type Row = Record<string, unknown>;

export interface PostSummary {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  coverImageUrl: string | null;
  publishedAt: string | null;
}

export interface PostDetail extends PostSummary {
  body: string;
}

function iso(value: unknown): string | null {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string") return value;
  return null;
}

function mapPost(row: Row): PostSummary {
  return {
    id: String(row.id),
    slug: String(row.slug ?? ""),
    title: String(row.title ?? ""),
    excerpt: String(row.excerpt ?? ""),
    coverImageUrl: (row.coverImageUrl as string | null) ?? null,
    publishedAt: iso(row.publishedAt),
  };
}

/** Latest published posts for /journal. Fail-soft []. */
export async function getPublishedPosts(take = 24): Promise<PostSummary[]> {
  try {
    const rows = (await prisma.post.findMany({
      where: { status: "PUBLISHED" },
      select: {
        id: true,
        slug: true,
        title: true,
        excerpt: true,
        coverImageUrl: true,
        publishedAt: true,
      },
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
      take,
    })) as unknown as Row[];
    return rows.map(mapPost);
  } catch {
    return [];
  }
}

/** One published post by slug, or null. Fail-soft null. */
export async function getPublishedPostBySlug(slug: string): Promise<PostDetail | null> {
  try {
    const row = (await prisma.post.findFirst({
      where: { slug, status: "PUBLISHED" },
      select: {
        id: true,
        slug: true,
        title: true,
        excerpt: true,
        body: true,
        coverImageUrl: true,
        publishedAt: true,
      },
    })) as unknown as Row | null;
    if (!row) return null;
    return { ...mapPost(row), body: String(row.body ?? "") };
  } catch {
    return null;
  }
}
