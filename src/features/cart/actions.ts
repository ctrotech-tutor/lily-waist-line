"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { ROUTES } from "@/lib/config/routes";
import prisma from "@/lib/db/prisma";
import {
  ActionError,
  assertOwnership,
  ERROR_CODES,
  withUserAction,
} from "@/lib/security";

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

const updateCartItemSchema = z.object({
  cartItemId: z.string().min(1, "Cart item is required"),
  quantity: z.number().int().min(0).max(99),
});

/** Set a cart line's quantity (0 removes it). Capped at available stock. */
export async function updateCartItemAction(input: z.infer<typeof updateCartItemSchema>) {
  return withUserAction(
    {
      schema: updateCartItemSchema,
      data: input,
      requireVerified: true,
      audit: { action: "cart.updateQuantity", entity: "CartItem", entityId: input.cartItemId },
    },
    async ({ user }, data) => {
      const item = (await prisma.cartItem.findUnique({
        where: { id: data.cartItemId },
        select: { id: true, userId: true, variantId: true },
      })) as unknown as { id: string; userId: string; variantId: string } | null;

      if (!item) throw new ActionError(ERROR_CODES.NOT_FOUND, "Cart item not found.");
      assertOwnership(item.userId, user);

      if (data.quantity === 0) {
        await prisma.cartItem.delete({ where: { id: item.id } });
        revalidatePath(ROUTES.CART);
        return { quantity: 0, capped: false };
      }

      const variant = (await prisma.productVariant.findUnique({
        where: { id: item.variantId },
        select: { stockQuantity: true },
      })) as unknown as { stockQuantity: number } | null;
      const stock = variant?.stockQuantity ?? 0;
      const finalQuantity = Math.min(data.quantity, stock);

      if (finalQuantity <= 0) {
        await prisma.cartItem.delete({ where: { id: item.id } });
        revalidatePath(ROUTES.CART);
        return { quantity: 0, capped: true };
      }

      await prisma.cartItem.update({
        where: { id: item.id },
        data: { quantity: finalQuantity },
      });

      revalidatePath(ROUTES.CART);
      return { quantity: finalQuantity, capped: finalQuantity < data.quantity };
    },
  );
}

const cartItemIdSchema = z.object({
  cartItemId: z.string().min(1, "Cart item is required"),
});

/** Remove a cart line. */
export async function removeCartItemAction(input: z.infer<typeof cartItemIdSchema>) {
  return withUserAction(
    {
      schema: cartItemIdSchema,
      data: input,
      requireVerified: true,
      audit: { action: "cart.remove", entity: "CartItem", entityId: input.cartItemId },
    },
    async ({ user }, data) => {
      const item = (await prisma.cartItem.findUnique({
        where: { id: data.cartItemId },
        select: { id: true, userId: true },
      })) as unknown as { id: string; userId: string } | null;

      if (!item) throw new ActionError(ERROR_CODES.NOT_FOUND, "Cart item not found.");
      assertOwnership(item.userId, user);

      await prisma.cartItem.delete({ where: { id: item.id } });
      revalidatePath(ROUTES.CART);
      return { removed: true };
    },
  );
}

/** Empty the cart (also releases any checkout holds for the user session). */
export async function clearCartAction() {
  return withUserAction(
    { requireVerified: true, audit: { action: "cart.clear", entity: "CartItem" } },
    async ({ user }) => {
      await prisma.cartItem.deleteMany({ where: { userId: user.id } });
      revalidatePath(ROUTES.CART);
      return { cleared: true };
    },
  );
}
