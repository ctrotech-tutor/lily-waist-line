"use server";

import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";

import { getCurrentUser } from "@/lib/auth";
import { ROUTES } from "@/lib/config/routes";
import {
  releaseCheckoutSession,
  reserveCartItems,
} from "@/features/inventory/service";
import { CHECKOUT_HOLD_TTL_MS } from "@/features/inventory/policy";
import {
  getPaymentDestination,
  isPaymentMethodAllowedForCountry,
  type PaymentMethodConfiguration,
} from "@/features/payments/policy";
import { sendOrderPlacedEmails } from "@/features/notifications/triggers";
import { recordStorefrontEvent } from "@/features/observability/service";
import { computeBundleDiscounts } from "@/features/bundles/pricing";
import { computeLoyaltyRedemption } from "@/features/loyalty/policy";
import { redeemPoints } from "@/features/loyalty/service";
import { getOrderDetailForViewer } from "@/features/orders/queries";
import prisma from "@/lib/db/prisma";
import {
  ActionError,
  ERROR_CODES,
  getRequestMeta,
  withUserAction,
  writeAuditLog,
} from "@/lib/security";

import {
  computeOrderTotals,
  checkCouponEligibility,
  computeCouponDiscount,
  formatOrderNumber,
  roundMoney,
  toCents,
  type CouponLike,
} from "./totals";
import {
  CHECKOUT_SESSION_COOKIE,
  placeOrderSchema,
  validateCouponSchema,
  type PlaceOrderInput,
  type ValidateCouponInput,
} from "./schemas";
import { getCartDetails } from "@/features/cart/queries";
import { moneyToNumber } from "@/features/catalog/pricing";
import {
  createOrderItemSnapshot,
  createShippingAddressSnapshot,
} from "@/features/orders/snapshots";

type Row = Record<string, unknown>;

async function readCheckoutSessionId(): Promise<string | null> {
  const store = await cookies();
  return store.get(CHECKOUT_SESSION_COOKIE)?.value ?? null;
}

/**
 * Enter checkout: release any previous session holds, place fresh 15-min
 * holds for the current cart, and remember the session in a cookie.
 * The client then routes to /checkout. Fails with a named product when
 * stock (or other shoppers' holds) runs out.
 */
export async function beginCheckoutAction(): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    const user = await getCurrentUser();
    if (!user) return { success: false, error: "Please log in to continue." };
    if (!user.emailVerified) {
      return { success: false, error: "Please verify your email before checkout." };
    }

    const previousSessionId = await readCheckoutSessionId();
    if (previousSessionId) {
      await releaseCheckoutSession(previousSessionId).catch(() => undefined);
    }

    const cart = await getCartDetails(user.id);
    const purchasable = cart.items.filter((item) => item.product.id);
    if (purchasable.length === 0) {
      return { success: false, error: "Your cart is empty. Add a product first." };
    }

    const sessionId = randomUUID();
    await reserveCartItems(
      purchasable.map((item) => ({
        cartItemId: item.id,
        variantId: item.variantId,
        quantity: item.quantity,
        productName: item.product.name,
      })),
      sessionId,
    );

    const cookieStore = await cookies();
    cookieStore.set(CHECKOUT_SESSION_COOKIE, sessionId, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: Math.floor(CHECKOUT_HOLD_TTL_MS / 1000),
    });

    return { success: true };
  } catch (error) {
    if (error instanceof ActionError) {
      return { success: false, error: error.message };
    }
    console.error("[checkout] begin failed:", error);
    return { success: false, error: "We couldn't start checkout. Please try again." };
  }
}

function mapCoupon(row: Row): CouponLike {
  return {
    code: String(row.code),
    type: String(row.type) as CouponLike["type"],
    value: moneyToNumber(row.value),
    minSubtotal: moneyToNumber(row.minSubtotal),
    maxDiscount:
      row.maxDiscount === null || row.maxDiscount === undefined
        ? null
        : moneyToNumber(row.maxDiscount),
    expiresAt: (row.expiresAt as Date | string | null) ?? null,
    usageLimit: (row.usageLimit as number | null) ?? null,
    usedCount: Number(row.usedCount ?? 0),
    active: Boolean(row.active),
  };
}

/**
 * Coupon preview for the checkout UI. The returned discount fields let the
 * client preview shipping/total; place-order always recomputes server-side.
 */
export async function validateCouponAction(input: ValidateCouponInput) {
  return withUserAction(
    { schema: validateCouponSchema, data: input, requireVerified: true },
    async (_ctx, data) => {
      const code = data.code.trim().toUpperCase();
      const row = (await prisma.coupon.findUnique({
        where: { code },
      })) as unknown as Row | null;
      if (!row) {
        return { eligible: false, message: "This code isn't valid.", discountAmount: 0, freeShipping: false, coupon: null };
      }
      const coupon = mapCoupon(row);
      const eligibility = checkCouponEligibility(coupon, data.subtotal);
      if (!eligibility.eligible) {
        return { eligible: false, message: eligibility.reason ?? "This code isn't valid.", discountAmount: 0, freeShipping: false, coupon: null };
      }
      const discount = computeCouponDiscount(data.subtotal, coupon);
      return {
        eligible: true,
        message: "Coupon applied.",
        discountAmount: discount.discountAmount,
        freeShipping: discount.freeShipping,
        coupon: {
          code: coupon.code,
          type: coupon.type,
          value: coupon.value,
          minSubtotal: coupon.minSubtotal,
          maxDiscount: coupon.maxDiscount,
        },
      };
    },
  );
}

/**
 * Place an order - one transaction:
 * idempotency short-circuit → fresh DB prices → address/payment/coupon
 * validation → server totals vs expected-total check → availability vs
 * stock + other shoppers' holds → conditional stock decrements →
 * order + item snapshots → COMMITTED reservations → coupon use → clear cart.
 */
export async function placeOrderAction(input: PlaceOrderInput) {
  return withUserAction(
    {
      schema: placeOrderSchema,
      data: input,
      requireVerified: true,
      // Audit is written manually after the transaction (needs orderId).
    },
    async ({ user }, data) => {
      // Idempotency: a double-submit returns the original order.
      const existingByKey = (await prisma.order.findUnique({
        where: { idempotencyKey: data.idempotencyKey },
        select: { id: true, orderNumber: true, userId: true },
      })) as unknown as { id: string; orderNumber: string; userId: string } | null;
      if (existingByKey) {
        if (existingByKey.userId !== user.id) {
          throw new ActionError(ERROR_CODES.FORBIDDEN);
        }
        return {
          orderId: existingByKey.id,
          orderNumber: existingByKey.orderNumber,
          duplicate: true,
        };
      }

      const sessionId = await readCheckoutSessionId();
      const now = new Date();

      const result = await prisma.$transaction(async (tx) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const client = tx as any;

        const cartItems = (await client.cartItem.findMany({
          where: { userId: user.id },
          include: {
            variant: { include: { product: true } },
          },
          orderBy: { createdAt: "asc" },
        })) as Row[];

        if (cartItems.length === 0) {
          throw new ActionError(ERROR_CODES.VALIDATION_ERROR, "Your cart is empty.");
        }

        type Line = {
          cartItemId: string;
          variantId: string;
          quantity: number;
          variantPrice: number | null;
          unitPrice: number;
          productId: string;
          productName: string;
          productSlug: string;
          size: string;
          compressionLevel: string;
          color: string | null;
          sku: string;
          stockQuantity: number;
        };

        const lines: Line[] = cartItems.map((item) => {
          const variant = item.variant as Row;
          const product = variant.product as Row;
          if (variant.deletedAt || product.deletedAt || product.status !== "ACTIVE") {
            throw new ActionError(
              ERROR_CODES.NOT_FOUND,
              `${String(product.name ?? "A product")} is no longer available.`,
            );
          }
          const basePrice = moneyToNumber(product.basePrice);
          const variantPrice =
            variant.price === null || variant.price === undefined
              ? null
              : moneyToNumber(variant.price);
          return {
            cartItemId: String(item.id),
            variantId: String(item.variantId),
            quantity: Number(item.quantity),
            variantPrice,
            unitPrice: variantPrice ?? basePrice,
            productId: String(product.id),
            productName: String(product.name),
            productSlug: String(product.slug),
            size: String(variant.size),
            compressionLevel: String(variant.compressionLevel),
            color: (variant.color as string | null) ?? null,
            sku: String(variant.sku),
            stockQuantity: Number(variant.stockQuantity),
          };
        });

        const address = (await client.address.findUnique({
          where: { id: data.addressId },
        })) as Row | null;
        if (!address || address.deletedAt || address.userId !== user.id) {
          throw new ActionError(ERROR_CODES.NOT_FOUND, "Selected address not found.");
        }

        const paymentConfig = (await client.paymentConfiguration.findUnique({
          where: { paymentMethod: data.paymentMethod },
        })) as Row | null;
        if (!paymentConfig?.enabled) {
          throw new ActionError(
            ERROR_CODES.RESOURCE_CONFLICT,
            "This payment method is currently unavailable. Choose another method or contact support.",
          );
        }
        if (!isPaymentMethodAllowedForCountry(String(address.country), data.paymentMethod)) {
          throw new ActionError(
            ERROR_CODES.RESOURCE_CONFLICT,
            "This payment method isn't available for your region. Choose another method.",
          );
        }

        let coupon: CouponLike | null = null;
        if (data.couponCode) {
          const couponRow = (await client.coupon.findUnique({
            where: { code: data.couponCode },
          })) as Row | null;
          if (!couponRow) {
            throw new ActionError(ERROR_CODES.VALIDATION_ERROR, "This coupon code isn't valid.");
          }
          coupon = mapCoupon(couponRow);
        }

        const subtotal = roundMoney(
          lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0),
        );
        if (coupon) {
          const eligibility = checkCouponEligibility(coupon, subtotal, now);
          if (!eligibility.eligible) {
            throw new ActionError(
              ERROR_CODES.VALIDATION_ERROR,
              eligibility.reason ?? "This coupon code isn't valid.",
            );
          }
        }

        const bundleRows = (await client.bundle.findMany({
          where: { isActive: true },
          include: { products: { select: { productId: true } } },
        })) as Array<{
          id: string;
          name: string;
          discountPercent: number;
          products: Array<{ productId: string }>;
        }>;
        const bundleResult = computeBundleDiscounts(
          lines.map((line) => ({
            productId: line.productId,
            unitPrice: line.unitPrice,
            quantity: line.quantity,
          })),
          bundleRows.map((bundle) => ({
            id: bundle.id,
            name: bundle.name,
            discountPercent: bundle.discountPercent,
            productIds: bundle.products.map((link) => link.productId),
          })),
        );

        let loyalty = { pointsUsed: 0, discountAmount: 0 };
        const requestedPoints = data.pointsToRedeem ?? 0;
        if (requestedPoints > 0) {
          const userRow = (await client.user.findUnique({
            where: { id: user.id },
            select: { loyaltyPoints: true },
          })) as { loyaltyPoints: number } | null;
          const couponDiscountAmount = coupon
            ? computeCouponDiscount(subtotal, coupon).discountAmount
            : 0;
          loyalty = computeLoyaltyRedemption({
            balance: Number(userRow?.loyaltyPoints ?? 0),
            requestedPoints,
            merchandiseAmount: Math.max(
              0,
              subtotal - bundleResult.totalDiscount - couponDiscountAmount,
            ),
          });
        }

        const totals = computeOrderTotals(
          lines.map((line) => ({ unitPrice: line.unitPrice, quantity: line.quantity })),
          coupon,
          {
            bundleDiscountAmount: bundleResult.totalDiscount,
            loyaltyDiscountAmount: loyalty.discountAmount,
          },
        );

        if (toCents(totals.total) !== toCents(data.expectedTotalCents / 100)) {
          throw new ActionError(
            ERROR_CODES.RESOURCE_CONFLICT,
            "Your order total changed. Refresh your cart and review the updated amount before placing the order.",
          );
        }

        const configForDestination: PaymentMethodConfiguration = {
          paymentMethod: data.paymentMethod,
          enabled: Boolean(paymentConfig.enabled),
          cashAppHandle: (paymentConfig.cashAppHandle as string | null) ?? null,
          paypalEmail: (paymentConfig.paypalEmail as string | null) ?? null,
          paypalHandle: (paymentConfig.paypalHandle as string | null) ?? null,
        };
        const destination = getPaymentDestination(
          data.paymentMethod,
          configForDestination,
          totals.total,
        );
        if (!destination) {
          throw new ActionError(
            ERROR_CODES.RESOURCE_CONFLICT,
            "The selected payment method has no valid recipient configured. Choose another method or contact support.",
          );
        }

        // Availability vs other shoppers' active holds (own session excluded).
        const sortedLines = [...lines].sort((a, b) => a.variantId.localeCompare(b.variantId));
        for (const line of sortedLines) {
          const holds = (await client.inventoryReservation.findMany({
            where: {
              variantId: line.variantId,
              status: "ACTIVE",
              expiresAt: { gt: now },
            },
            select: { quantity: true, checkoutSessionId: true },
          })) as Array<{ quantity: number; checkoutSessionId: string | null }>;
          const othersHeld = holds
            .filter((hold) => hold.checkoutSessionId !== sessionId)
            .reduce((sum, hold) => sum + hold.quantity, 0);
          if (line.quantity > line.stockQuantity - othersHeld) {
            throw new ActionError(
              ERROR_CODES.INSUFFICIENT_STOCK,
              `${line.productName} doesn't have enough stock left. Refresh your cart and try again.`,
            );
          }
        }

        // Conditional decrements (stock + price snapshot) in stable order.
        for (const line of sortedLines) {
          const updated = await client.productVariant.updateMany({
            where: {
              id: line.variantId,
              productId: line.productId,
              stockQuantity: { gte: line.quantity },
              price: line.variantPrice,
            },
            data: { stockQuantity: { decrement: line.quantity } },
          });
          if (updated.count !== 1) {
            throw new ActionError(
              ERROR_CODES.INSUFFICIENT_STOCK,
              `Stock or price changed for ${line.productName}. Refresh your cart and try again.`,
            );
          }
        }

        const orderId = randomUUID();
        const orderNumber = formatOrderNumber(orderId);
        const order = await client.order.create({
          data: {
            id: orderId,
            orderNumber,
            idempotencyKey: data.idempotencyKey,
            userId: user.id,
            addressId: String(address.id),
            ...createShippingAddressSnapshot({
              firstName: String(address.firstName),
              lastName: String(address.lastName),
              company: (address.company as string | null) ?? null,
              addressLine1: String(address.addressLine1),
              addressLine2: (address.addressLine2 as string | null) ?? null,
              city: String(address.city),
              state: String(address.state),
              postalCode: String(address.postalCode),
              country: String(address.country),
              phone: (address.phone as string | null) ?? null,
            }),
            subtotal: totals.subtotal,
            shippingFee: totals.shippingFee,
            taxAmount: totals.taxAmount,
            discountAmount: totals.discountAmount,
            bundleDiscountAmount: totals.bundleDiscountAmount,
            loyaltyDiscountAmount: totals.loyaltyDiscountAmount,
            loyaltyPointsRedeemed: loyalty.pointsUsed,
            couponCode: coupon?.code ?? null,
            total: totals.total,
            currency: "USD",
            paymentMethod: data.paymentMethod,
            paymentRecipient: destination.recipient,
            paymentUrl: destination.url,
            paymentStatus: "PENDING",
            fulfillmentStatus: "PENDING",
            metadata: sessionId ? { checkoutSessionId: sessionId } : undefined,
          },
        });

        for (const line of lines) {
          await client.orderItem.create({
            data: {
              orderId: order.id,
              productId: line.productId,
              variantId: line.variantId,
              ...createOrderItemSnapshot(line.productName, {
                size: line.size,
                compressionLevel: line.compressionLevel,
                color: line.color,
                sku: line.sku,
              }),
              quantity: line.quantity,
              unitPrice: line.unitPrice,
              discountAmount: 0,
            },
          });
        }

        // Commit this session's holds; create COMMITTED rows for any remainder.
        for (const line of lines) {
          let covered = 0;
          if (sessionId) {
            const holds = (await client.inventoryReservation.findMany({
              where: {
                checkoutSessionId: sessionId,
                variantId: line.variantId,
                status: "ACTIVE",
              },
              select: { id: true, quantity: true },
            })) as Array<{ id: string; quantity: number }>;
            for (const hold of holds) {
              await client.inventoryReservation.update({
                where: { id: hold.id },
                data: { status: "COMMITTED", committedAt: now, orderId: order.id },
              });
              covered += hold.quantity;
            }
          }
          const remainder = line.quantity - covered;
          if (remainder > 0) {
            await client.inventoryReservation.create({
              data: {
                variantId: line.variantId,
                quantity: remainder,
                status: "COMMITTED",
                expiresAt: now,
                cartItemId: line.cartItemId,
                checkoutSessionId: sessionId,
                orderId: order.id,
                committedAt: now,
              },
            });
          }
        }

        if (coupon) {
          await client.coupon.update({
            where: { code: coupon.code },
            data: { usedCount: { increment: 1 } },
          });
        }

        if (loyalty.pointsUsed > 0) {
          await redeemPoints(client, {
            userId: user.id,
            points: loyalty.pointsUsed,
            orderId: String(order.id),
            orderNumber: String(order.orderNumber),
          });
        }

        await client.cartItem.deleteMany({ where: { userId: user.id } });

        return {
          orderId: String(order.id),
          orderNumber: String(order.orderNumber),
          totalCents: toCents(totals.total),
        };
      });

      const meta = await getRequestMeta();
      await writeAuditLog({
        actorId: user.id,
        actorRole: user.role,
        action: "checkout.placeOrder",
        entity: "Order",
        entityId: result.orderId,
        after: {
          orderNumber: result.orderNumber,
          paymentMethod: data.paymentMethod,
          couponCode: data.couponCode ?? null,
        },
        ...meta,
      });

      // Authoritative funnel event (server-side, fail-soft, never throws).
      await recordStorefrontEvent(
        {
          eventType: "order_placed",
          path: ROUTES.CHECKOUT,
          metadata: {
            source: "checkout",
            orderId: result.orderId,
            paymentMethod: data.paymentMethod,
            totalCents: result.totalCents,
          },
        },
        user.id,
      );

      // Order confirmation + payment instructions (never throws).
      const placedOrder = await getOrderDetailForViewer(result.orderId, {
        id: user.id,
        role: user.role,
      }).catch(() => null);
      if (placedOrder) {
        await sendOrderPlacedEmails(placedOrder, {
          fullName: user.fullName,
          email: user.email,
        });
      }

      const cookieStore = await cookies();
      cookieStore.delete(CHECKOUT_SESSION_COOKIE);

      revalidatePath(ROUTES.CART);
      revalidatePath(ROUTES.CHECKOUT);
      revalidatePath(ROUTES.SHOP);

      return { ...result, duplicate: false };
    },
  );
}
