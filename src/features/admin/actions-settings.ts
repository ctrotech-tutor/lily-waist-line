"use server";

import { revalidatePath } from "next/cache";

import { revalidateProductCatalog, revalidatePaymentConfig } from "@/lib/cache/revalidate";
import prisma from "@/lib/db/prisma";
import {
  ActionError,
  ERROR_CODES,
  getRequestMeta,
  withAdminAction,
  writeAuditLog,
} from "@/lib/security";
import { removeObjects, STORAGE_BUCKETS } from "@/lib/storage/service";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

import {
  clearAllDataSchema,
  updatePaymentConfigsSchema,
  type UpdatePaymentConfigsInput,
} from "./schemas";

type Row = Record<string, unknown>;

/**
 * Update Cash App / PayPal configuration (legacy semantics): enabling a
 * method requires its destination; disabled methods clear their fields.
 */
export async function updatePaymentConfigurationsAction(
  input: UpdatePaymentConfigsInput,
) {
  return withAdminAction(
    { schema: updatePaymentConfigsSchema, data: input },
    async ({ user }, data) => {
      if (data.cashAppEnabled && !data.cashAppHandle) {
        throw new ActionError(
          ERROR_CODES.VALIDATION_ERROR,
          "Cash App handle is required when Cash App is enabled.",
        );
      }
      if (data.paypalEnabled && !data.paypalEmail && !data.paypalHandle) {
        throw new ActionError(
          ERROR_CODES.VALIDATION_ERROR,
          "PayPal email or handle is required when PayPal is enabled.",
        );
      }

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const db = prisma as any;
      await db.$transaction([
        db.paymentConfiguration.upsert({
          where: { paymentMethod: "CASH_APP" },
          update: {
            enabled: data.cashAppEnabled,
            cashAppHandle: data.cashAppEnabled ? data.cashAppHandle : null,
            paypalEmail: null,
            paypalHandle: null,
          },
          create: {
            paymentMethod: "CASH_APP",
            enabled: data.cashAppEnabled,
            cashAppHandle: data.cashAppEnabled ? data.cashAppHandle : null,
          },
        }),
        db.paymentConfiguration.upsert({
          where: { paymentMethod: "PAYPAL" },
          update: {
            enabled: data.paypalEnabled,
            paypalEmail: data.paypalEnabled ? (data.paypalEmail || null) : null,
            paypalHandle: data.paypalEnabled ? (data.paypalHandle || null) : null,
            cashAppHandle: null,
          },
          create: {
            paymentMethod: "PAYPAL",
            enabled: data.paypalEnabled,
            paypalEmail: data.paypalEnabled ? (data.paypalEmail || null) : null,
            paypalHandle: data.paypalEnabled ? (data.paypalHandle || null) : null,
          },
        }),
      ]);

      const meta = await getRequestMeta();
      await writeAuditLog({
        actorId: user.id,
        actorRole: user.role,
        action: "settings.payment.update",
        entity: "PaymentConfiguration",
        after: {
          cashAppEnabled: data.cashAppEnabled,
          paypalEnabled: data.paypalEnabled,
        },
        ...meta,
      });

      revalidatePaymentConfig();
      revalidatePath("/admin/settings");
      return { cashAppEnabled: data.cashAppEnabled, paypalEnabled: data.paypalEnabled };
    },
  );
}

/** Reset payment configuration to disabled defaults (legacy reset-system). */
export async function resetPaymentSettingsAction() {
  return withAdminAction({}, async ({ user }) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const db = prisma as any;
    await db.$transaction([
      db.paymentConfiguration.deleteMany(),
      db.paymentConfiguration.createMany({
        data: [
          { paymentMethod: "CASH_APP", enabled: false },
          { paymentMethod: "PAYPAL", enabled: false },
        ],
      }),
    ]);

    const meta = await getRequestMeta();
    await writeAuditLog({
      actorId: user.id,
      actorRole: user.role,
      action: "settings.payment.reset",
      entity: "PaymentConfiguration",
      ...meta,
    });

    revalidatePaymentConfig();
    revalidatePath("/admin/settings");
    return { reset: true };
  });
}

export interface ExportStoreDataResult {
  json: string;
  fileName: string;
}

/** Full store export as JSON (legacy export-data, new-schema fields). */
export async function exportStoreDataAction() {
  return withAdminAction({}, async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const db = prisma as any;
    const [customers, orders, products, paymentConfigs] = await Promise.all([
      db.user.findMany({
        where: { role: "CUSTOMER" },
        select: {
          id: true, email: true, fullName: true, phone: true, role: true,
          emailVerified: true, createdAt: true, updatedAt: true,
          addresses: {
            select: {
              id: true, firstName: true, lastName: true, addressLine1: true,
              addressLine2: true, city: true, state: true, postalCode: true,
              country: true, phone: true, isDefault: true,
            },
          },
        },
      }),
      db.order.findMany({
        select: {
          id: true, orderNumber: true, userId: true,
          shippingFirstName: true, shippingLastName: true, shippingCompany: true,
          shippingAddressLine1: true, shippingAddressLine2: true, shippingCity: true,
          shippingState: true, shippingPostalCode: true, shippingCountry: true,
          shippingPhone: true, subtotal: true, shippingFee: true, taxAmount: true,
          discountAmount: true, couponCode: true, total: true, currency: true,
          paymentMethod: true, paymentStatus: true, fulfillmentStatus: true,
          paidAt: true, fulfilledAt: true, createdAt: true, updatedAt: true,
          orderItems: {
            select: {
              id: true, orderId: true, productId: true, variantId: true,
              productNameSnapshot: true, variantSizeSnapshot: true,
              variantCompressionLevelSnapshot: true, variantColorSnapshot: true,
              variantSkuSnapshot: true, quantity: true, unitPrice: true, discountAmount: true,
            },
          },
          paymentProofs: {
            select: { id: true, orderId: true, storagePath: true, status: true, uploadedAt: true },
          },
          shipments: {
            select: {
              id: true, orderId: true, carrier: true, trackingNumber: true,
              trackingUrl: true, shippedAt: true, deliveredAt: true,
            },
          },
        },
      }),
      db.product.findMany({
        where: { deletedAt: null },
        select: {
          id: true, name: true, slug: true, shortDescription: true, description: true,
          basePrice: true, compareAtPrice: true, status: true, createdAt: true, updatedAt: true,
          variants: {
            where: { deletedAt: null },
            select: {
              id: true, productId: true, size: true, compressionLevel: true,
              color: true, sku: true, price: true, stockQuantity: true,
            },
          },
          images: {
            select: { id: true, productId: true, url: true, storagePath: true, imageType: true, sortOrder: true },
          },
        },
      }),
      db.paymentConfiguration.findMany(),
    ]);

    const data = {
      exportedAt: new Date().toISOString(),
      customers,
      orders,
      products,
      paymentConfigs,
    };
    const stamp = new Date().toISOString().slice(0, 10);
    return {
      json: JSON.stringify(data, null, 2),
      fileName: `lily-waist-line-export-${stamp}.json`,
    };
  });
}

/**
 * Clear all store data (customers, orders, products, carts, wishlists,
 * addresses + their Auth users and storage objects). Admins, payment
 * configuration, coupons and the audit trail are preserved. Requires
 * the typed confirmation phrase; counts are audited before and after.
 */
export async function clearAllStoreDataAction(input: { confirmPhrase: string }) {
  return withAdminAction(
    { schema: clearAllDataSchema, data: input },
    async ({ user }) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const db = prisma as any;

      // Snapshot ids/paths for Auth + storage cleanup (best-effort after tx).
      const [customerRows, proofRows, imageRows] = await Promise.all([
        db.user.findMany({
          where: { role: "CUSTOMER" },
          select: { id: true, avatarStoragePath: true },
        }),
        db.paymentProof.findMany({ select: { storagePath: true } }),
        db.productImage.findMany({ select: { storagePath: true } }),
      ]);
      const customerIds: string[] = customerRows.map((row: Row) => String(row.id));
      const avatarPaths: string[] = customerRows
        .map((row: Row) => row.avatarStoragePath as string | null)
        .filter((path: string | null): path is string => Boolean(path));
      const proofPaths: string[] = proofRows.map((row: Row) => String(row.storagePath));
      const imagePaths: string[] = imageRows.map((row: Row) => String(row.storagePath));

      const counts = await prisma.$transaction<{ users: number; orders: number; products: number }>(
        async (tx: never) => {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const client = tx as any;
          const beforeCounts = {
            users: await client.user.count({ where: { role: "CUSTOMER" } }),
            orders: await client.order.count(),
            products: await client.product.count(),
          };

          // Detach audit actor FKs pointing at soon-deleted customers.
          await client.auditLog.updateMany({
            where: { actor: { role: "CUSTOMER" } },
            data: { actorId: null },
          });

          await client.paymentProof.deleteMany();
          await client.shipment.deleteMany();
          await client.inventoryReservation.deleteMany();
          await client.orderItem.deleteMany();
          await client.order.deleteMany();
          await client.cartItem.deleteMany();
          await client.wishlistItem.deleteMany();
          await client.address.deleteMany();
          await client.user.deleteMany({ where: { role: "CUSTOMER" } });
          await client.productImage.deleteMany();
          await client.productVariant.deleteMany();
          await client.product.deleteMany();

          return beforeCounts;
        },
      );

      // Best-effort cleanup outside the DB transaction.
      await removeObjects(STORAGE_BUCKETS.productImages, imagePaths).catch(() => undefined);
      await removeObjects(STORAGE_BUCKETS.paymentProofs, proofPaths).catch(() => undefined);
      if (avatarPaths.length > 0) {
        await removeObjects(STORAGE_BUCKETS.userAvatars, avatarPaths).catch(() => undefined);
      }
      if (customerIds.length > 0) {
        try {
          const admin = getSupabaseAdmin();
          await Promise.allSettled(
            customerIds.map((id) => admin.auth.admin.deleteUser(id)),
          );
        } catch (error) {
          console.error("[admin] auth cleanup after clear-data failed:", error);
        }
      }

      const meta = await getRequestMeta();
      await writeAuditLog({
        actorId: user.id,
        actorRole: user.role,
        action: "settings.data.clear",
        entity: "Store",
        before: {
          customers: counts.users,
          orders: counts.orders,
          products: counts.products,
        },
        after: { cleared: true },
        ...meta,
      });

      revalidatePaymentConfig();
      revalidateProductCatalog();
      revalidatePath("/admin");
      revalidatePath("/admin/settings");
      revalidatePath("/admin/orders");
      revalidatePath("/admin/products");
      revalidatePath("/admin/customers");
      revalidatePath("/shop");
      revalidatePath("/");

      return { cleared: counts };
    },
  );
}
