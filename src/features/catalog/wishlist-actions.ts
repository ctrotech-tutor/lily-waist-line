"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { ROUTES } from "@/lib/config/routes";
import prisma from "@/lib/db/prisma";
import { ActionError, ERROR_CODES, withUserAction } from "@/lib/security";

const toggleWishlistSchema = z.object({
  productId: z.string().min(1, "Product is required"),
});

export type ToggleWishlistInput = z.infer<typeof toggleWishlistSchema>;

/**
 * Toggle a product on the signed-in user's wishlist.
 * Returns the new wishlisted state so the client heart can sync exactly.
 */
export async function toggleWishlistAction(input: ToggleWishlistInput) {
  return withUserAction(
    {
      schema: toggleWishlistSchema,
      data: input,
      requireVerified: true,
      audit: { action: "wishlist.toggle", entity: "WishlistItem", entityId: input.productId },
    },
    async ({ user }, data) => {
      const product = (await prisma.product.findUnique({
        where: { id: data.productId },
        select: { id: true, status: true, deletedAt: true },
      })) as unknown as { id: string; status: string; deletedAt: Date | null } | null;

      if (!product || product.deletedAt || product.status !== "ACTIVE") {
        throw new ActionError(ERROR_CODES.NOT_FOUND, "Product not found.");
      }

      const existing = (await prisma.wishlistItem.findUnique({
        where: { userId_productId: { userId: user.id, productId: data.productId } },
        select: { id: true },
      })) as unknown as { id: string } | null;

      let wishlisted: boolean;
      if (existing) {
        await prisma.wishlistItem.delete({ where: { id: existing.id } });
        wishlisted = false;
      } else {
        await prisma.wishlistItem.create({
          data: { userId: user.id, productId: data.productId },
        });
        wishlisted = true;
      }

      revalidatePath(ROUTES.SHOP);
      revalidatePath(ROUTES.WISHLIST);
      return { wishlisted };
    },
  );
}
