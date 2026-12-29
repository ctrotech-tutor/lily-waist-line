"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { ROUTE_BUILDERS, ROUTES } from "@/lib/config/routes";
import prisma from "@/lib/db/prisma";
import { revalidateProductCatalog } from "@/lib/cache/revalidate";
import { ActionError, ERROR_CODES, withAdminAction } from "@/lib/security";

const setReviewPublishedSchema = z.object({
  reviewId: z.string().min(1, "Review is required"),
  isPublished: z.boolean(),
});

export type SetReviewPublishedInput = z.infer<typeof setReviewPublishedSchema>;

/** Publish or hide a customer review (moderation). */
export async function setReviewPublishedAction(input: SetReviewPublishedInput) {
  return withAdminAction(
    {
      schema: setReviewPublishedSchema,
      data: input,
      audit: {
        action: input.isPublished ? "reviews.publish" : "reviews.hide",
        entity: "Review",
        entityId: input.reviewId,
      },
    },
    async (_ctx, data) => {
      const review = (await prisma.review.findUnique({
        where: { id: data.reviewId },
        select: {
          id: true,
          product: { select: { id: true, slug: true } },
        },
      })) as unknown as {
        id: string;
        product: { id: string; slug: string } | null;
      } | null;

      if (!review) {
        throw new ActionError(ERROR_CODES.NOT_FOUND, "Review not found.");
      }

      await prisma.review.update({
        where: { id: data.reviewId },
        data: { isPublished: data.isPublished },
      });

      revalidatePath(ROUTES.ADMIN_REVIEWS);
      if (review.product) {
        revalidatePath(ROUTE_BUILDERS.product(review.product.id, review.product.slug));
        revalidateProductCatalog(review.product.slug, review.product.id);
      }

      return { reviewId: data.reviewId, isPublished: data.isPublished };
    },
  );
}
