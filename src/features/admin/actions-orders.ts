"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { restockOrderInTransaction } from "@/features/inventory/service";
import {
  sendOrderCancelledEmail,
  sendOrderDeliveredEmail,
  sendOrderProcessingEmail,
  sendOrderShippedEmail,
  sendPaymentReceivedEmail,
  sendPaymentRejectedEmail,
  sendShippingUpdateEmail,
} from "@/features/notifications/triggers";
import { moneyToNumber } from "@/features/catalog/pricing";
import {
  creditOrderEarnings,
  refundOrderRedemption,
  reverseOrderEarnings,
} from "@/features/loyalty/service";
import { getOrderDetailForViewer } from "@/features/orders/queries";
import { canTransitionFulfillment, type FulfillmentStatus } from "@/features/orders/policy";
import type { OrderDetail } from "@/features/orders/types";
import { verifyPaymentSchema, type VerifyPaymentInput } from "@/features/payments/schemas";
import prisma from "@/lib/db/prisma";
import {
  ActionError,
  ERROR_CODES,
  getRequestMeta,
  withAdminAction,
  writeAuditLog,
} from "@/lib/security";

/** Load order detail + customer for post-action emails (best-effort). */
async function loadEmailContext(
  orderId: string,
  viewer: { id: string; role: string },
): Promise<{ order: OrderDetail; customer: { fullName: string; email: string } } | null> {
  const order = await getOrderDetailForViewer(orderId, viewer).catch(() => null);
  if (!order) return null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const db = prisma as any;
  const customerRow = await db.user
    .findUnique({
      where: { id: order.userId },
      select: { fullName: true, email: true },
    })
    .catch(() => null);
  if (!customerRow) return null;
  return {
    order,
    customer: { fullName: String(customerRow.fullName), email: String(customerRow.email) },
  };
}

function revalidateOrderPaths(orderId?: string): void {
  revalidatePath("/admin/orders");
  revalidatePath("/orders");
  if (orderId) {
    revalidatePath(`/admin/orders/${orderId}`);
    revalidatePath(`/orders/${orderId}`);
    revalidatePath(`/order/confirmation/${orderId}`);
  }
}

/**
 * Approve/reject payment proof(s) for an order (legacy semantics adapted
 * to the reservation model):
 * - APPROVE → proof(s) VERIFIED, order PAID (+paidAt).
 * - REJECT  → proof(s) REJECTED with reason, order REJECTED + fulfillment
 *   CANCELLED, reserved stock restocked exactly once.
 * With proofId only that proof transitions; without it, all pending
 * proofs transition (legacy behavior).
 */
export async function verifyPaymentAction(input: VerifyPaymentInput) {
  return withAdminAction(
    { schema: verifyPaymentSchema, data: input },
    async ({ user }, data) => {
      const now = new Date();

      const outcome = await prisma.$transaction(async (tx) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const client = tx as any;

        const order = await client.order.findUnique({
          where: { id: data.orderId },
          select: {
            id: true,
            orderNumber: true,
            userId: true,
            total: true,
            loyaltyPointsRedeemed: true,
            paymentStatus: true,
            fulfillmentStatus: true,
          },
        });
        if (!order) throw new ActionError(ERROR_CODES.NOT_FOUND, "Order not found.");
        if (order.paymentStatus !== "PENDING") {
          throw new ActionError(
            ERROR_CODES.RESOURCE_CONFLICT,
            `Cannot verify payment for order with status: ${order.paymentStatus}`,
          );
        }
        if (order.fulfillmentStatus === "CANCELLED") {
          throw new ActionError(
            ERROR_CODES.RESOURCE_CONFLICT,
            "This order is cancelled and its inventory has been released.",
          );
        }

        const pending = (await client.paymentProof.findMany({
          where: { orderId: order.id, status: "PENDING" },
          orderBy: { uploadedAt: "desc" },
          select: { id: true },
        })) as Array<{ id: string }>;
        if (pending.length === 0) {
          throw new ActionError(
            ERROR_CODES.RESOURCE_CONFLICT,
            "No payment proof found for this order.",
          );
        }

        let targetIds: string[];
        if (data.proofId) {
          if (!pending.some((proof) => proof.id === data.proofId)) {
            throw new ActionError(
              ERROR_CODES.NOT_FOUND,
              "That payment proof is no longer pending.",
            );
          }
          targetIds = [data.proofId];
        } else {
          targetIds = pending.map((proof) => proof.id);
        }

        const proofStatus = data.action === "APPROVE" ? "VERIFIED" : "REJECTED";
        await client.paymentProof.updateMany({
          where: { id: { in: targetIds }, status: "PENDING" },
          data: {
            status: proofStatus,
            reviewedById: user.id,
            reviewedAt: now,
            rejectionReason: data.action === "REJECT" ? (data.reason ?? null) : null,
          },
        });

        if (data.action === "APPROVE") {
          const updated = await client.order.updateMany({
            where: { id: order.id, paymentStatus: "PENDING" },
            data: { paymentStatus: "PAID", paidAt: now },
          });
          if (updated.count !== 1) {
            throw new ActionError(
              ERROR_CODES.RESOURCE_CONFLICT,
              "The order changed while it was being reviewed. Refresh and try again.",
            );
          }
          await creditOrderEarnings(client, {
            orderId: order.id,
            orderNumber: String(order.orderNumber),
            userId: order.userId,
            totalDollars: moneyToNumber(order.total),
          });
        } else {
          const updated = await client.order.updateMany({
            where: { id: order.id, paymentStatus: "PENDING" },
            data: { paymentStatus: "REJECTED", fulfillmentStatus: "CANCELLED" },
          });
          if (updated.count !== 1) {
            throw new ActionError(
              ERROR_CODES.RESOURCE_CONFLICT,
              "The order changed while it was being reviewed. Refresh and try again.",
            );
          }
          await restockOrderInTransaction(client, order.id, now);
          await refundOrderRedemption(client, order);
        }

        return {
          orderNumber: String(order.orderNumber),
          newPaymentStatus: data.action === "APPROVE" ? "PAID" : "REJECTED",
          proofCount: targetIds.length,
        };
      });

      const meta = await getRequestMeta();
      await writeAuditLog({
        actorId: user.id,
        actorRole: user.role,
        action: data.action === "APPROVE" ? "orders.payment.verify" : "orders.payment.reject",
        entity: "Order",
        entityId: data.orderId,
        before: { paymentStatus: "PENDING" },
        after: {
          paymentStatus: outcome.newPaymentStatus,
          proofCount: outcome.proofCount,
          ...(data.action === "REJECT" && data.reason
            ? { reason: data.reason }
            : {}),
        },
        ...meta,
      });

      const verifyEmail = await loadEmailContext(data.orderId, {
        id: user.id,
        role: user.role,
      });
      if (verifyEmail) {
        if (data.action === "APPROVE") {
          await sendPaymentReceivedEmail(verifyEmail.order, verifyEmail.customer);
        } else {
          await sendPaymentRejectedEmail(
            verifyEmail.order,
            verifyEmail.customer,
            data.reason,
          );
        }
      }

      revalidateOrderPaths(data.orderId);
      return {
        newPaymentStatus: outcome.newPaymentStatus,
        orderNumber: outcome.orderNumber,
      };
    },
  );
}

const updateFulfillmentSchema = z.object({
  orderId: z.string().min(1, "Order ID is required"),
  newStatus: z.enum(["PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"]),
});

/**
 * Fulfillment transitions (legacy VALID_TRANSITIONS). Non-cancel moves
 * require PAID. Cancelling restocks unshipped units (paid or unpaid) and
 * rejects still-pending proofs. SHIPPED/DELIVERED maintain shipment rows.
 */
export async function updateFulfillmentAction(
  input: z.infer<typeof updateFulfillmentSchema>,
) {
  return withAdminAction(
    { schema: updateFulfillmentSchema, data: input },
    async ({ user }, data) => {
      const now = new Date();
      const newStatus = data.newStatus as FulfillmentStatus;

      const outcome = await prisma.$transaction(async (tx) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const client = tx as any;

        const order = await client.order.findUnique({
          where: { id: data.orderId },
          select: {
            id: true,
            orderNumber: true,
            userId: true,
            total: true,
            loyaltyPointsRedeemed: true,
            paymentStatus: true,
            fulfillmentStatus: true,
          },
        });
        if (!order) throw new ActionError(ERROR_CODES.NOT_FOUND, "Order not found.");

        if (order.paymentStatus !== "PAID" && newStatus !== "CANCELLED") {
          throw new ActionError(
            ERROR_CODES.RESOURCE_CONFLICT,
            "Cannot update fulfillment status for unpaid order.",
          );
        }

        const current = order.fulfillmentStatus as FulfillmentStatus;
        if (!canTransitionFulfillment(current, newStatus)) {
          throw new ActionError(
            ERROR_CODES.RESOURCE_CONFLICT,
            `Invalid fulfillment status transition from ${current} to ${newStatus}.`,
          );
        }

        const updated = await client.order.updateMany({
          where: { id: order.id, fulfillmentStatus: current },
          data: {
            fulfillmentStatus: newStatus,
            fulfilledAt: newStatus === "DELIVERED" ? now : undefined,
          },
        });
        if (updated.count !== 1) {
          throw new ActionError(
            ERROR_CODES.RESOURCE_CONFLICT,
            "The order changed while it was being updated. Refresh and try again.",
          );
        }

        if (newStatus === "CANCELLED") {
          await restockOrderInTransaction(client, order.id, now);
          await refundOrderRedemption(client, order);
          if (order.paymentStatus === "PAID") {
            await reverseOrderEarnings(client, order);
          }
          await client.paymentProof.updateMany({
            where: { orderId: order.id, status: "PENDING" },
            data: {
              status: "REJECTED",
              rejectionReason: "The order was cancelled before payment-proof review.",
              reviewedById: user.id,
              reviewedAt: now,
            },
          });
        }

        if (newStatus === "SHIPPED") {
          const existing = await client.shipment.findFirst({
            where: { orderId: order.id },
            orderBy: { shippedAt: "desc" },
          });
          if (existing) {
            await client.shipment.update({
              where: { id: existing.id },
              data: { status: "SHIPPED", shippedAt: existing.shippedAt ?? now },
            });
          } else {
            await client.shipment.create({
              data: { orderId: order.id, carrier: "PENDING", status: "SHIPPED", shippedAt: now },
            });
          }
        }

        if (newStatus === "DELIVERED") {
          await client.shipment.updateMany({
            where: { orderId: order.id },
            data: { status: "DELIVERED", deliveredAt: now },
          });
        }

        return {
          orderNumber: String(order.orderNumber),
          previousStatus: current,
        };
      });

      const meta = await getRequestMeta();
      await writeAuditLog({
        actorId: user.id,
        actorRole: user.role,
        action: "orders.fulfillment.update",
        entity: "Order",
        entityId: data.orderId,
        before: { fulfillmentStatus: outcome.previousStatus },
        after: { fulfillmentStatus: newStatus },
        ...meta,
      });

      const fulfillmentEmail = await loadEmailContext(data.orderId, {
        id: user.id,
        role: user.role,
      });
      if (fulfillmentEmail) {
        if (newStatus === "PROCESSING") {
          await sendOrderProcessingEmail(fulfillmentEmail.order, fulfillmentEmail.customer);
        } else if (newStatus === "SHIPPED") {
          await sendOrderShippedEmail(fulfillmentEmail.order, fulfillmentEmail.customer);
        } else if (newStatus === "DELIVERED") {
          await sendOrderDeliveredEmail(fulfillmentEmail.order, fulfillmentEmail.customer);
        } else if (newStatus === "CANCELLED") {
          await sendOrderCancelledEmail(
            fulfillmentEmail.order,
            fulfillmentEmail.customer,
            "Your order was cancelled by our team. If you already paid, a refund will be arranged. Please contact support.",
          );
        }
      }

      revalidateOrderPaths(data.orderId);
      return {
        previousStatus: outcome.previousStatus,
        newStatus,
        orderNumber: outcome.orderNumber,
      };
    },
  );
}

const addTrackingSchema = z.object({
  orderId: z.string().min(1, "Order ID is required"),
  carrier: z.string().trim().min(1, "Carrier name is required").max(100),
  trackingNumber: z.string().trim().min(1, "Tracking number is required").max(100),
  trackingUrl: z
    .string()
    .trim()
    .max(500)
    .optional()
    .or(z.literal(""))
    .transform((value) => (value ? value : undefined)),
  estimatedDelivery: z.string().trim().max(100).optional().or(z.literal("")),
});

/**
 * Add/update tracking for an order. Requires PAID + fulfillment at
 * PROCESSING or SHIPPED; moves PROCESSING → SHIPPED automatically.
 */
export async function addTrackingAction(input: z.infer<typeof addTrackingSchema>) {
  return withAdminAction(
    { schema: addTrackingSchema, data: input },
    async ({ user }, data) => {
      const now = new Date();
      const trackingUrl = data.trackingUrl || null;
      const estimatedDelivery = data.estimatedDelivery || null;

      const outcome = await prisma.$transaction(async (tx) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const client = tx as any;

        const order = await client.order.findUnique({
          where: { id: data.orderId },
          select: {
            id: true,
            orderNumber: true,
            userId: true,
            total: true,
            loyaltyPointsRedeemed: true,
            paymentStatus: true,
            fulfillmentStatus: true,
          },
        });
        if (!order) throw new ActionError(ERROR_CODES.NOT_FOUND, "Order not found.");
        if (order.paymentStatus !== "PAID") {
          throw new ActionError(
            ERROR_CODES.RESOURCE_CONFLICT,
            "Cannot add tracking number for unpaid order.",
          );
        }
        if (order.fulfillmentStatus === "PENDING") {
          throw new ActionError(
            ERROR_CODES.RESOURCE_CONFLICT,
            "Cannot add tracking number for order that has not been processed.",
          );
        }
        if (order.fulfillmentStatus === "CANCELLED" || order.fulfillmentStatus === "DELIVERED") {
          throw new ActionError(
            ERROR_CODES.RESOURCE_CONFLICT,
            "Cannot add tracking number for a cancelled or delivered order.",
          );
        }

        const existing = await client.shipment.findFirst({
          where: { orderId: order.id },
          orderBy: { shippedAt: "desc" },
        });

        const shipment = existing
          ? await client.shipment.update({
              where: { id: existing.id },
              data: {
                carrier: data.carrier,
                trackingNumber: data.trackingNumber,
                trackingUrl,
                estimatedDelivery,
                status: "SHIPPED",
                shippedAt: existing.shiphedAt ?? now,
              },
            })
          : await client.shipment.create({
              data: {
                orderId: order.id,
                carrier: data.carrier,
                trackingNumber: data.trackingNumber,
                trackingUrl,
                estimatedDelivery,
                status: "SHIPPED",
                shippedAt: now,
              },
            });

        let statusAdvanced = false;
        if (order.fulfillmentStatus === "PROCESSING") {
          await client.order.update({
            where: { id: order.id },
            data: { fulfillmentStatus: "SHIPPED" },
          });
          statusAdvanced = true;
        }

        return {
          orderNumber: String(order.orderNumber),
          shipmentId: String(shipment.id),
          statusAdvanced,
        };
      });

      const meta = await getRequestMeta();
      await writeAuditLog({
        actorId: user.id,
        actorRole: user.role,
        action: "orders.tracking.add",
        entity: "Shipment",
        entityId: outcome.shipmentId,
        after: {
          orderId: data.orderId,
          carrier: data.carrier,
          trackingNumber: data.trackingNumber,
        },
        ...meta,
      });

      const trackingEmail = await loadEmailContext(data.orderId, {
        id: user.id,
        role: user.role,
      });
      if (trackingEmail) {
        await sendShippingUpdateEmail(trackingEmail.order, trackingEmail.customer, {
          carrier: data.carrier,
          trackingNumber: data.trackingNumber,
          estimatedDelivery,
        });
      }

      revalidateOrderPaths(data.orderId);
      return {
        shipmentId: outcome.shipmentId,
        statusAdvanced: outcome.statusAdvanced,
        orderNumber: outcome.orderNumber,
      };
    },
  );
}
