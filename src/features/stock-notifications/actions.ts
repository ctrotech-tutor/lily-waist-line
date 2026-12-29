"use server";

import { z } from "zod";

import prisma from "@/lib/db/prisma";
import { checkStockNotifyRateLimit } from "@/lib/security/rate-limit";

const subscribeSchema = z.object({
  email: z.string().trim().toLowerCase().email("Please enter a valid email address.").max(254),
  productId: z.string().min(1),
  variantId: z.string().min(1).nullable().optional(),
});

export type SubscribeStockNotificationInput = z.infer<typeof subscribeSchema>;
export type SubscribeStockNotificationResult =
  | { ok: true }
  | { ok: false; message: string };

/**
 * Public back-in-stock signup (guests welcome). One pending alert per
 * email per variant (or per product when no variant is chosen).
 * Duplicate signups succeed quietly so nobody gets double emails.
 */
export async function subscribeStockNotificationAction(
  input: SubscribeStockNotificationInput,
): Promise<SubscribeStockNotificationResult> {
  const parsed = subscribeSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Please enter a valid email address." };
  }
  const { email, productId } = parsed.data;
  let variantId: string | null = parsed.data.variantId ?? null;

  try {
    const rate = await checkStockNotifyRateLimit(email).catch(() => ({ allowed: true }));
    if (!rate.allowed) {
      return {
        ok: false,
        message: "Too many signups from this email for now. Please try again later.",
      };
    }

    const product = (await prisma.product.findUnique({
      where: { id: productId },
      select: { id: true, status: true },
    })) as unknown as { id: string; status: string } | null;

    if (!product || product.status !== "ACTIVE") {
      return { ok: false, message: "That trainer is not available right now." };
    }

    // A stale or mismatched variant falls back to a product-wide alert.
    if (variantId) {
      const variant = (await prisma.productVariant.findFirst({
        where: { id: variantId, productId, deletedAt: null },
        select: { id: true },
      })) as unknown as { id: string } | null;
      if (!variant) variantId = null;
    }

    const existing = (await prisma.stockNotification.findFirst({
      where: { email, productId, variantId },
      select: { id: true },
    })) as unknown as { id: string } | null;
    if (existing) return { ok: true };

    await prisma.stockNotification.create({
      data: { email, productId, variantId },
    });
    return { ok: true };
  } catch (error) {
    // Unique-index race (double submit) is a success from the user's view.
    const code = (error as { code?: string })?.code;
    if (code === "P2002") return { ok: true };
    console.error("[stock-notifications] signup failed:", error);
    return {
      ok: false,
      message: "Something went wrong saving your alert. Please try again in a moment.",
    };
  }
}
