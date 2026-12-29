"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { ROUTES } from "@/lib/config/routes";
import prisma from "@/lib/db/prisma";
import { ActionError, ERROR_CODES, withUserAction } from "@/lib/security";

/**
 * Minimal cart add — Phase 4 ships the product-page wiring; the full cart
 * page, quantity edits and the reservation engine land in Phase 5.
 * Quantity is capped at current stock (reservations guard checkout later).
 */

const addToCartSchema = z.object({
  variantId: z.string().min(1, "Variant is required"),
  quantity: z.number().int().min(1).max(99).default(1),
});

export type AddToCartInput = z.infer<typeof addToCartSchema>;

export async function addToCartAction(input: AddToCartInput) {
  return withUserAction(
    {
      schema: addToCartSchema,
      data: input,
      requireVerified: true,
      audit: { action: "cart.add", entity: "CartItem", entityId: input.variantId },
    },
    async ({ user }, data) => {
      const variant = (await prisma.productVariant.findUnique({
        where: { id: data.variantId },
        select: {
          id: true,
          stockQuantity: true,
          deletedAt: true,
          product: { select: { id: true, status: true, deletedAt: true } },
        },
      })) as unknown as {
        id: string;
        stockQuantity: number;
        deletedAt: Date | null;
        product: { id: string; status: string; deletedAt: Date | null } | null;
      } | null;

      if (
        !variant ||
        variant.deletedAt ||
        !variant.product ||
        variant.product.deletedAt ||
        variant.product.status !== "ACTIVE"
      ) {
        throw new ActionError(ERROR_CODES.NOT_FOUND, "This item is no longer available.");
      }
      if (variant.stockQuantity <= 0) {
        throw new ActionError(ERROR_CODES.INSUFFICIENT_STOCK, "This item is out of stock.");
      }

      const existing = (await prisma.cartItem.findUnique({
        where: { userId_variantId: { userId: user.id, variantId: data.variantId } },
        select: { id: true, quantity: true },
      })) as unknown as { id: string; quantity: number } | null;

      const requested = (existing?.quantity ?? 0) + data.quantity;
      const finalQuantity = Math.min(requested, variant.stockQuantity);
      const capped = finalQuantity < requested;

      if (existing) {
        await prisma.cartItem.update({
          where: { id: existing.id },
          data: { quantity: finalQuantity },
        });
      } else {
        await prisma.cartItem.create({
          data: { userId: user.id, variantId: data.variantId, quantity: finalQuantity },
        });
      }

      revalidatePath(ROUTES.CART);
      return { quantity: finalQuantity, capped };
    },
  );
}
