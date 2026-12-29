"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { nextAvailableSlug } from "@/features/admin/slug";
import { ROUTE_BUILDERS, ROUTES } from "@/lib/config/routes";
import prisma from "@/lib/db/prisma";
import { ActionError, ERROR_CODES, withAdminAction } from "@/lib/security";

const postStatusSchema = z.enum(["DRAFT", "PUBLISHED"]);

const postFieldsSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(160),
  excerpt: z.string().trim().min(1, "Excerpt is required").max(320),
  body: z.string().trim().min(1, "Body is required").max(20000),
  coverImageUrl: z.string().trim().max(1000).nullable().optional(),
  status: postStatusSchema,
});

const createPostSchema = postFieldsSchema;
const updatePostSchema = postFieldsSchema.extend({
  postId: z.string().min(1, "Post is required"),
});
const deletePostSchema = z.object({ postId: z.string().min(1, "Post is required") });

export type CreatePostInput = z.infer<typeof createPostSchema>;
export type UpdatePostInput = z.infer<typeof updatePostSchema>;

function revalidateJournal(slug?: string) {
  revalidatePath(ROUTES.ADMIN_POSTS);
  revalidatePath(ROUTES.JOURNAL);
  revalidatePath("/sitemap.xml");
  if (slug) revalidatePath(ROUTE_BUILDERS.journalPost(slug));
}

export async function createPostAction(input: CreatePostInput) {
  return withAdminAction(
    {
      schema: createPostSchema,
      data: input,
      audit: { action: "posts.create", entity: "Post" },
    },
    async (_ctx, data) => {
      const taken = new Set(
        (
          (await prisma.post.findMany({ select: { slug: true } })) as unknown as Array<{
            slug: string;
          }>
        ).map((row) => row.slug),
      );
      const slug = nextAvailableSlug(data.title, taken);
      const now = new Date();

      const post = (await prisma.post.create({
        data: {
          slug,
          title: data.title,
          excerpt: data.excerpt,
          body: data.body,
          coverImageUrl: data.coverImageUrl || null,
          status: data.status,
          publishedAt: data.status === "PUBLISHED" ? now : null,
        },
        select: { id: true, slug: true },
      })) as unknown as { id: string; slug: string };

      revalidateJournal(post.slug);
      return { postId: post.id, slug: post.slug };
    },
  );
}

export async function updatePostAction(input: UpdatePostInput) {
  return withAdminAction(
    {
      schema: updatePostSchema,
      data: input,
      audit: { action: "posts.update", entity: "Post", entityId: input.postId },
    },
    async (_ctx, data) => {
      const existing = (await prisma.post.findUnique({
        where: { id: data.postId },
        select: { id: true, publishedAt: true },
      })) as unknown as { id: string; publishedAt: Date | string | null } | null;
      if (!existing) throw new ActionError(ERROR_CODES.NOT_FOUND, "Post not found.");

      const now = new Date();
      const publishedAt =
        data.status === "PUBLISHED" ? (existing.publishedAt ?? now) : null;

      await prisma.post.update({
        where: { id: data.postId },
        data: {
          title: data.title,
          excerpt: data.excerpt,
          body: data.body,
          coverImageUrl: data.coverImageUrl || null,
          status: data.status,
          publishedAt,
        },
      });

      revalidateJournal();
      return { postId: data.postId };
    },
  );
}

export async function deletePostAction(input: { postId: string }) {
  return withAdminAction(
    {
      schema: deletePostSchema,
      data: input,
      audit: { action: "posts.delete", entity: "Post", entityId: input.postId },
    },
    async (_ctx, data) => {
      const existing = (await prisma.post.findUnique({
        where: { id: data.postId },
        select: { id: true },
      })) as unknown as { id: string } | null;
      if (!existing) throw new ActionError(ERROR_CODES.NOT_FOUND, "Post not found.");
      await prisma.post.delete({ where: { id: data.postId } });
      revalidateJournal();
      return { postId: data.postId };
    },
  );
}

