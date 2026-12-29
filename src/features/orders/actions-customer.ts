"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { restockOrderInTransaction } from "@/features/inventory/service";
import { sendOrderCancelledEmail } from "@/features/notifications/triggers";
import prisma from "@/lib/db/prisma";
import {
  ActionError,
  assertOwnership,
  ERROR_CODES,
  getRequestMeta,
  withUserAction,
  writeAuditLog,
} from "@/lib/security";

import { refundOrderRedemption } from "@/features/loyalty/service";

import { canCustomerCancelOrder } from "./policy";

const cancelOrderSchema = z.object({
  orderId: z.string().min(1, "Order is required"),
});

/**
 * Customer self-cancel for unpaid, unshipped orders: cancels fulfillment,
 * rejects any pending proofs, and restocks reserved units exactly once.
 */
export async function cancelOrderAction(input: z.infer<typeof cancelOrderSchema>) {
  return withUserAction(
    { schema: cancelOrderSchema, data: input, requireVerified: true },
    async ({ user }, data) => {
      const now = new Date();

      await prisma.$transaction(async (tx) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const client = tx as any;

        const order = await client.order.findUnique({
          where: { id: data.orderId },
          select: {
            id: true,
            userId: true,
            loyaltyPointsRedeemed: true,
            paymentStatus: true,
            fulfillmentStatus: true,
          },
        });
        if (!order) throw new ActionError(ERROR_CODES.NOT_FOUND, "Order not found.");
        assertOwnership(order.userId, user);

        if (!canCustomerCancelOrder(order)) {
          throw new ActionError(
            ERROR_CODES.RESOURCE_CONFLICT,
            "This order can no longer be cancelled online. Please contact support.",
          );
        }

        const updated = await client.order.updateMany({
          where: {
            id: order.id,
            paymentStatus: order.paymentStatus,
            fulfillmentStatus: order.fulfillmentStatus,
          },
          data: { fulfillmentStatus: "CANCELLED" },
        });
        if (updated.count !== 1) {
          throw new ActionError(
            ERROR_CODES.RESOURCE_CONFLICT,
            "This order just changed. Refresh and try again.",
          );
        }

        await restockOrderInTransaction(client, order.id, now);
        await refundOrderRedemption(client, order);
        await client.paymentProof.updateMany({
          where: { orderId: order.id, status: "PENDING" },
          data: {
            status: "REJECTED",
            rejectionReason: "Order cancelled by customer.",
          },
        });
      });

      const meta = await getRequestMeta();
      await writeAuditLog({
        actorId: user.id,
        actorRole: user.role,
        action: "orders.cancel",
        entity: "Order",
        entityId: data.orderId,
        ...meta,
      });

      // Cancellation confirmation email (never throws).
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const db = prisma as any;
      const cancelledOrder = await db.order
        .findUnique({
          where: { id: data.orderId },
          select: { orderNumber: true },
        })
        .catch(() => null);
      if (cancelledOrder) {
        await sendOrderCancelledEmail(
          { orderNumber: String(cancelledOrder.orderNumber) },
          { fullName: user.fullName, email: user.email },
          "You cancelled this order online. If you've already paid, please contact support to arrange a refund.",
        );
      }

      revalidatePath("/orders");
      revalidatePath(`/orders/${data.orderId}`);
      revalidatePath(`/order/confirmation/${data.orderId}`);
      return { cancelled: true };
    },
  );
}
