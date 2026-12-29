import "server-only";

import type { OrderDetail } from "@/features/orders/types";
import {
  sendLoyaltyReminderEmail,
  sendPostDeliveryPromptEmail,
} from "@/features/notifications/triggers";
import prisma from "@/lib/db/prisma";

import {
  DAY_MS,
  isLoyaltyReminderDue,
  isPostDeliveryPromptDue,
  LOYALTY_REMINDER_COOLDOWN_DAYS,
  LOYALTY_REMINDER_MIN_POINTS,
  POST_DELIVERY_PROMPT_AFTER_DAYS,
} from "./policy";

type Row = Record<string, unknown>;

function dateValue(value: unknown): Date | null {
  if (!value) return null;
  const parsed = value instanceof Date ? value : new Date(String(value));
  return Number.isFinite(parsed.getTime()) ? parsed : null;
}

/**
 * Send review/fit-photo prompts three days after delivery. Orders whose
 * customer has already reviewed an ordered product or submitted a fit
 * photo are marked handled without another email. Only successful sends
 * are marked, so a provider outage can be retried by the next cron run.
 */
export async function sendPostDeliveryPrompts(now: Date = new Date()): Promise<number> {
  const threshold = new Date(now.getTime() - POST_DELIVERY_PROMPT_AFTER_DAYS * DAY_MS);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const db = prisma as any;

  const candidates = (await db.order.findMany({
    where: {
      paymentStatus: "PAID",
      fulfillmentStatus: "DELIVERED",
      postDeliveryPromptSentAt: null,
      fulfilledAt: { lte: threshold, not: null },
    },
    include: {
      user: {
        select: {
          id: true,
          fullName: true,
          email: true,
          emailVerified: true,
          referralCode: true,
        },
      },
      orderItems: {
        include: { product: { select: { slug: true } } },
        orderBy: { createdAt: "asc" },
      },
    },
    orderBy: { fulfilledAt: "asc" },
    take: 50,
  })) as Row[];

  let sent = 0;
  for (const candidate of candidates) {
    try {
      const orderId = String(candidate.id);
      const user = (candidate.user as Row | undefined) ?? {};
      const userId = String(user.id ?? candidate.userId ?? "");
      const items = ((candidate.orderItems as Row[] | undefined) ?? []).map((item) => {
        const product = (item.product as Row | undefined) ?? {};
        return {
          productId: String(item.productId ?? ""),
          productName: String(item.productNameSnapshot ?? "your trainer"),
          productSlug: String(product.slug ?? "product"),
        };
      });
      const productIds = items.map((item) => item.productId).filter(Boolean);

      const [reviewCount, photoCount] = await Promise.all([
        db.review.count({
          where: { userId, productId: { in: productIds } },
        }) as Promise<number>,
        db.customerPhoto.count({
          where: {
            userId,
            OR: [{ orderId }, { productId: { in: productIds } }],
          },
        }) as Promise<number>,
      ]);

      const firstItem = items[0];
      const alreadyEngaged = reviewCount > 0 || photoCount > 0;
      const due = isPostDeliveryPromptDue({
        deliveredAt: dateValue(candidate.fulfilledAt),
        promptSentAt: dateValue(candidate.postDeliveryPromptSentAt),
        alreadyEngaged,
        now,
      });

      if (!due || !firstItem || !user.email) {
        if (alreadyEngaged) {
          await db.order.update({
            where: { id: orderId },
            data: { postDeliveryPromptSentAt: now },
          });
        }
        continue;
      }

      const result = await sendPostDeliveryPromptEmail({
        order: candidate as unknown as OrderDetail,
        customer: {
          fullName: String(user.fullName ?? ""),
          email: String(user.email),
        },
        productName: firstItem.productName,
        productId: firstItem.productId,
        productSlug: firstItem.productSlug,
        referralCode: (user.referralCode as string | null) ?? null,
      });

      if (result.success) {
        await db.order.update({
          where: { id: orderId },
          data: { postDeliveryPromptSentAt: now },
        });
        if (userId) {
          await db.user.update({
            where: { id: userId },
            data: { lastReferralInviteAt: now },
          });
        }
        sent += 1;
      }
    } catch (error) {
      console.error("[lifecycle] post-delivery prompt failed for order", candidate.id, error);
    }
  }

  return sent;
}

/**
 * Remind dormant customers with at least $1 of loyalty value. A customer
 * is eligible after 45 days without a paid order and can receive this
 * reminder at most once every 30 days.
 */
export async function sendLoyaltyReminders(now: Date = new Date()): Promise<number> {
  const cooldownBefore = new Date(now.getTime() - LOYALTY_REMINDER_COOLDOWN_DAYS * DAY_MS);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const db = prisma as any;

  const candidates = (await db.user.findMany({
    where: {
      role: "CUSTOMER",
      deletedAt: null,
      isActive: true,
      emailVerified: true,
      loyaltyPoints: { gte: LOYALTY_REMINDER_MIN_POINTS },
      OR: [{ lastLoyaltyReminderAt: null }, { lastLoyaltyReminderAt: { lte: cooldownBefore } }],
      orders: { some: { paymentStatus: "PAID" } },
    },
    select: {
      id: true,
      fullName: true,
      email: true,
      loyaltyPoints: true,
      referralCode: true,
      lastLoyaltyReminderAt: true,
      orders: {
        where: { paymentStatus: "PAID" },
        select: { paidAt: true, createdAt: true },
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
    orderBy: { updatedAt: "asc" },
    take: 100,
  })) as Row[];

  let sent = 0;
  for (const candidate of candidates) {
    try {
      const orders = (candidate.orders as Row[] | undefined) ?? [];
      const latest = orders[0] ?? {};
      const pointsBalance = Math.max(0, Math.floor(Number(candidate.loyaltyPoints ?? 0)));
      const due = isLoyaltyReminderDue({
        pointsBalance,
        lastPaidAt: dateValue(latest.paidAt) ?? dateValue(latest.createdAt),
        lastReminderAt: dateValue(candidate.lastLoyaltyReminderAt),
        now,
      });
      if (!due || !candidate.email) continue;

      const result = await sendLoyaltyReminderEmail({
        customer: {
          fullName: String(candidate.fullName ?? ""),
          email: String(candidate.email),
        },
        pointsBalance,
        referralCode: (candidate.referralCode as string | null) ?? null,
      });

      if (result.success) {
        await db.user.update({
          where: { id: String(candidate.id) },
          data: { lastLoyaltyReminderAt: now },
        });
        sent += 1;
      }
    } catch (error) {
      console.error("[lifecycle] loyalty reminder failed for user", candidate.id, error);
    }
  }

  return sent;
}

export async function runLifecycleSweeps(now: Date = new Date()): Promise<{
  postDeliveryPromptsSent: number;
  loyaltyRemindersSent: number;
}> {
  const [postDeliveryPromptsSent, loyaltyRemindersSent] = await Promise.all([
    sendPostDeliveryPrompts(now),
    sendLoyaltyReminders(now),
  ]);
  return { postDeliveryPromptsSent, loyaltyRemindersSent };
}
