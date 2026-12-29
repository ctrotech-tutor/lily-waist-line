import "server-only";

import { formatPrice } from "@/features/catalog/pricing";
import { sendCartReminderEmail } from "@/features/notifications/triggers";
import prisma from "@/lib/db/prisma";

import { getCartDetails } from "./queries";
import { CART_REMINDER_AGE_MS, decideCartReminder } from "./reminder-policy";


/**
 * Send abandoned-cart reminders: carts untouched for 24h+ with no
 * reminder since the last activity. Each send stamps
 * User.lastCartReminderAt, so daily runs never repeat until the cart
 * changes. Items whose product is no longer ACTIVE are filtered out.
 * Best effort per customer; never throws to the caller.
 */
export async function sendCartReminders(now: Date = new Date()): Promise<number> {
  const threshold = new Date(now.getTime() - CART_REMINDER_AGE_MS);

  const groups = (await prisma.cartItem.groupBy({
    by: ["userId"],
    _max: { updatedAt: true },
    _count: { _all: true },
    where: { updatedAt: { lte: threshold } },
    orderBy: { _max: { updatedAt: "asc" } },
    take: 200,
  })) as unknown as Array<{
    userId: string;
    _max: { updatedAt: Date | string | null };
    _count: { _all: number };
  }>;

  let sent = 0;
  for (const group of groups) {
    const latestActivityAt = group._max.updatedAt;
    if (!latestActivityAt) continue;

    try {
      const user = (await prisma.user.findUnique({
        where: { id: group.userId },
        select: {
          id: true,
          email: true,
          fullName: true,
          isActive: true,
          deletedAt: true,
          lastCartReminderAt: true,
        },
      })) as unknown as {
        id: string;
        email: string;
        fullName: string;
        isActive: boolean;
        deletedAt: Date | string | null;
        lastCartReminderAt: Date | string | null;
      } | null;
      if (!user || !user.isActive || user.deletedAt) continue;

      const eligible = decideCartReminder(
        {
          latestItemActivityAt: latestActivityAt,
          lastCartReminderAt: user.lastCartReminderAt,
          itemCount: group._count._all,
        },
        now,
      );
      if (!eligible) continue;

      const cart = await getCartDetails(user.id);
      if (cart.items.length === 0) continue;

      // Only pitch items whose product is still purchasable.
      const variantIds = cart.items.map((item) => item.variantId);
      const variantRows = (await prisma.productVariant.findMany({
        where: { id: { in: variantIds } },
        select: { id: true, product: { select: { status: true } } },
      })) as unknown as Array<{ id: string; product: { status: string } | null }>;
      const activeVariantIds = new Set(
        variantRows
          .filter((row) => row.product?.status === "ACTIVE")
          .map((row) => row.id),
      );
      const items = cart.items.filter((item) => activeVariantIds.has(item.variantId));
      if (items.length === 0) continue;

      const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
      await sendCartReminderEmail(
        { email: user.email, fullName: user.fullName },
        items.map((item) => ({
          name: item.product.name,
          variantLabel: `${item.variant.size} · ${item.variant.compressionLevel}${
            item.variant.color ? ` · ${item.variant.color}` : ""
          }`,
          quantity: item.quantity,
          lineLabel: formatPrice(item.lineTotal),
        })),
        formatPrice(Math.round(subtotal * 100) / 100),
      );
      await prisma.user.update({
        where: { id: user.id },
        data: { lastCartReminderAt: now },
      });
      sent += 1;
    } catch (error) {
      console.error("[cart-reminders] failed for user", group.userId, error);
    }
  }
  return sent;
}

