"use server";

import { revalidatePath } from "next/cache";

import { revalidateProductCatalog } from "@/lib/cache/revalidate";
import { ROUTE_BUILDERS } from "@/lib/config/routes";
import prisma from "@/lib/db/prisma";
import { ActionError, ERROR_CODES, withUserAction } from "@/lib/security";

import { getReviewEligibility } from "./queries";
import { submitReviewSchema, type SubmitReviewInput } from "./schemas";

/** "Adaeze O." style byline so full names stay private in reviews. */
function displayName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "Customer";
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[parts.length - 1].charAt(0).toUpperCase()}.`;
}

/**
 * Create or edit the signed-in customer's review for a product.
 * Verified-purchase gate: a PAID order containing the product is required,
 * checked server-side against order items (never trusted from the client).
 */
export async function submitReviewAction(input: SubmitReviewInput) {
  return withUserAction(
    {
      schema: submitReviewSchema,
      data: input,
      requireVerified: true,
      audit: { action: "reviews.create", entity: "Review", entityId: input.productId },
    },
    async ({ user }, data) => {
      const product = (await prisma.product.findUnique({
        where: { id: data.productId },
        select: { id: true, slug: true, status: true, deletedAt: true },
      })) as unknown as {
        id: string;
        slug: string;
        status: string;
        deletedAt: Date | null;
      } | null;

      if (!product || product.deletedAt || product.status !== "ACTIVE") {
        throw new ActionError(ERROR_CODES.NOT_FOUND, "This product is not available.");
      }

      const eligibility = await getReviewEligibility(user.id, data.productId);
      if (!eligibility.canReview) {
        throw new ActionError(
          ERROR_CODES.FORBIDDEN,
          "You can only review items you have bought. Once your order is paid, you can share your fit.",
        );
      }

      const payload = {
        rating: data.rating,
        title: data.title?.trim() ? data.title.trim() : null,
        body: data.body.trim(),
        sizePurchased: data.sizePurchased ?? eligibility.sizePurchased,
        authorName: displayName(user.fullName),
      };

      let reviewId: string;
      if (eligibility.existingReview) {
        const updated = (await prisma.review.update({
          where: { id: eligibility.existingReview.id },
          data: payload,
          select: { id: true },
        })) as unknown as { id: string };
        reviewId = updated.id;
      } else {
        const created = (await prisma.review.create({
          data: {
            productId: data.productId,
            userId: user.id,
            orderId: eligibility.orderId,
            verifiedPurchase: true,
            isPublished: true,
            ...payload,
          },
          select: { id: true },
        })) as unknown as { id: string };
        reviewId = created.id;
      }

      const productPath = ROUTE_BUILDERS.product(product.id, product.slug);
      revalidatePath(productPath);
      revalidateProductCatalog(product.slug, product.id);

      return { reviewId, edited: Boolean(eligibility.existingReview) };
    },
  );
}
