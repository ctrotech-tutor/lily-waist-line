"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { distributeTotalStock } from "@/features/inventory/stock-allocation";
import prisma from "@/lib/db/prisma";
import { revalidateProductCatalog } from "@/lib/cache/revalidate";
import {
  ActionError,
  ERROR_CODES,
  getRequestMeta,
  withAdminAction,
  writeAuditLog,
} from "@/lib/security";
import { removeObjects, STORAGE_BUCKETS } from "@/lib/storage/service";

import {
  createProductSchema,
  deleteProductSchema,
  setProductStatusSchema,
  updateProductSchema,
  type CreateProductInput,
  type UpdateProductInput,
} from "./schemas";
import { nextAvailableSlug, nextAvailableSku, slugify } from "./slug";

type Row = Record<string, unknown>;

function revalidateProduct(productId?: string, slug?: string): void {
  revalidatePath("/admin/products");
  if (productId) revalidatePath(`/admin/products/${productId}/edit`);
  revalidateProductCatalog(slug, productId);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function assertNoActiveHolds(client: any, productId: string): Promise<void> {
  const active = await client.inventoryReservation.count({
    where: {
      status: "ACTIVE",
      expiresAt: { gt: new Date() },
      variant: { productId, deletedAt: null },
    },
  });
  if (active > 0) {
    throw new ActionError(
      ERROR_CODES.RESOURCE_CONFLICT,
      "Customers have items from this product in active checkouts. Try again in a few minutes.",
    );
  }
}

/** Create product with size×compression variants, distributed stock, images. */
export async function createProductAction(input: CreateProductInput) {
  return withAdminAction(
    { schema: createProductSchema, data: input },
    async ({ user }, data) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const db = prisma as any;

      const taken = new Set<string>(
        (
          await db.product.findMany({
            where: { slug: { startsWith: slugify(data.name) || "product" } },
            select: { slug: true },
          })
        ).map((row: Row) => String(row.slug)),
      );
      const slug = nextAvailableSlug(data.name, taken);

      const combos: Array<{ size: string; compressionLevel: string }> = [];
      for (const size of data.sizes) {
        for (const compressionLevel of data.compressionLevels) {
          combos.push({ size, compressionLevel });
        }
      }
      const stockByVariant = distributeTotalStock(data.stockQuantity, combos.length);

      const created = await prisma.$transaction<{ id: string; slug: string }>(
        async (tx: never) => {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const client = tx as any;

          const product = await client.product.create({
            data: {
              name: data.name,
              slug,
              shortDescription: data.shortDescription,
              description: data.description,
              basePrice: data.basePrice,
              compareAtPrice: data.compareAtPrice ?? null,
              status: data.status,
            },
          });

          const idsBySize: Record<string, string[]> = {};
          for (let i = 0; i < combos.length; i += 1) {
            const combo = combos[i];
            const variant = await client.productVariant.create({
              data: {
                productId: product.id,
                size: combo.size,
                compressionLevel: combo.compressionLevel,
                sku: nextAvailableSku(slug, combo.size, combo.compressionLevel, new Set()),
                price: data.variantPrices?.[combo.size] ?? null,
                stockQuantity: stockByVariant[i],
              },
            });
            (idsBySize[combo.size] ??= []).push(variant.id);
          }

          if (data.mainImage) {
            await client.productImage.create({
              data: {
                productId: product.id,
                url: data.mainImage.url,
                storagePath: data.mainImage.storagePath,
                imageType: "main",
                sortOrder: 0,
                isDefault: true,
              },
            });
          }

          for (const image of data.imageUrls) {
            await client.productImage.create({
              data: {
                productId: product.id,
                url: image.url,
                storagePath: image.storagePath,
                imageType: "gallery",
                sortOrder: image.sortOrder,
              },
            });
          }

          if (data.variantImages) {
            for (const [size, image] of Object.entries(data.variantImages)) {
              for (const variantId of idsBySize[size] ?? []) {
                await client.productImage.create({
                  data: {
                    productId: product.id,
                    variantId,
                    url: image.url,
                    storagePath: image.storagePath,
                    imageType: "variant",
                    sortOrder: 0,
                  },
                });
              }
            }
          }

          return { id: String(product.id), slug: String(product.slug) };
        },
      );

      const meta = await getRequestMeta();
      await writeAuditLog({
        actorId: user.id,
        actorRole: user.role,
        action: "products.create",
        entity: "Product",
        entityId: created.id,
        after: { name: data.name, slug: created.slug, status: data.status },
        ...meta,
      });

      revalidateProduct(created.id, created.slug);
      return { id: created.id, slug: created.slug };
    },
  );
}

/**
 * Update product (legacy semantics adapted): variant restructuring
 * retires variants with order history (stock 0) instead of deleting;
 * stock/variant changes are blocked while shoppers hold ACTIVE
 * checkout reservations on the product.
 */
export async function updateProductAction(input: UpdateProductInput) {
  return withAdminAction(
    { schema: updateProductSchema, data: input },
    async ({ user }, data) => {
      const removedStoragePaths: string[] = [];

      const result = await prisma.$transaction<{
        id: string;
        slug: string;
        previousStatus: string;
      }>(async (tx: never) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const client = tx as any;

        const product = await client.product.findUnique({
          where: { id: data.productId },
        });
        if (!product || product.deletedAt) {
          throw new ActionError(ERROR_CODES.NOT_FOUND, "Product not found.");
        }

        const existingVariants = await client.productVariant.findMany({
          where: { productId: data.productId, deletedAt: null },
        });
        const currentCombos = new Set(
          existingVariants.map((v: Row) => `${v.size}:${v.compressionLevel}`),
        );
        const hasVariantConfig = data.sizes !== undefined && data.compressionLevels !== undefined;
        const desiredCombos = new Set<string>();
        if (hasVariantConfig) {
          for (const size of data.sizes!) {
            for (const compressionLevel of data.compressionLevels!) {
              desiredCombos.add(`${size}:${compressionLevel}`);
            }
          }
        }
        const combosChanged =
          hasVariantConfig &&
          (desiredCombos.size !== currentCombos.size ||
            [...desiredCombos].some((combo) => !currentCombos.has(combo)));
        const currentTotalStock = existingVariants.reduce(
          (sum: number, v: Row) => sum + Number(v.stockQuantity ?? 0),
          0,
        );
        const stockChanged =
          data.stockQuantity !== undefined && data.stockQuantity !== currentTotalStock;

        if (stockChanged || combosChanged) {
          if (combosChanged && data.stockQuantity === undefined) {
            throw new ActionError(
              ERROR_CODES.VALIDATION_ERROR,
              "Provide the total stock quantity when changing product variants.",
            );
          }
          await assertNoActiveHolds(client, data.productId);
        }

        // 1. Removed images (scoped to this product).
        if (data.imageIdsToRemove && data.imageIdsToRemove.length > 0) {
          const removed = await client.productImage.findMany({
            where: { id: { in: data.imageIdsToRemove }, productId: data.productId },
            select: { storagePath: true },
          });
          for (const image of removed) removedStoragePaths.push(String(image.storagePath));
          await client.productImage.deleteMany({
            where: { id: { in: data.imageIdsToRemove }, productId: data.productId },
          });
        }

        // 2. Variant restructuring.
        if (combosChanged) {
          for (const variant of existingVariants) {
            const combo = `${variant.size}:${variant.compressionLevel}`;
            if (desiredCombos.has(combo)) continue;
            const orderItemCount = await client.orderItem.count({
              where: { variantId: variant.id },
            });
            if (orderItemCount > 0) {
              await client.productVariant.update({
                where: { id: variant.id },
                data: { stockQuantity: 0 },
              });
            } else {
              await client.productVariant.delete({ where: { id: variant.id } });
            }
          }
          const liveVariants = await client.productVariant.findMany({
            where: { productId: data.productId },
            select: { id: true, sku: true },
          });
          const keptSkus = new Set<string>(liveVariants.map((v: Row) => String(v.sku)));
          for (const combo of desiredCombos) {
            if (currentCombos.has(combo)) continue;
            const [size, compressionLevel] = combo.split(":");
            const sku = nextAvailableSku(product.slug, size, compressionLevel, keptSkus);
            keptSkus.add(sku);
            await client.productVariant.create({
              data: {
                productId: data.productId,
                size,
                compressionLevel,
                sku,
                price: data.variantPrices?.[size] ?? null,
                stockQuantity: 0,
              },
            });
          }
        }

        // 3. Per-size variant images.
        if (data.variantImages) {
          const currentVariants = await client.productVariant.findMany({
            where: { productId: data.productId, deletedAt: null },
            select: { id: true, size: true },
          });
          for (const [size, image] of Object.entries(data.variantImages)) {
            const variantIds = currentVariants
              .filter((v: Row) => v.size === size)
              .map((v: Row) => String(v.id));
            if (variantIds.length === 0) continue;
            if (image === null) {
              const removed = await client.productImage.findMany({
                where: { variantId: { in: variantIds }, imageType: "variant" },
                select: { storagePath: true },
              });
              for (const row of removed) removedStoragePaths.push(String(row.storagePath));
              await client.productImage.deleteMany({
                where: { variantId: { in: variantIds }, imageType: "variant" },
              });
            } else if (!image.existing) {
              const removed = await client.productImage.findMany({
                where: { variantId: { in: variantIds }, imageType: "variant" },
                select: { storagePath: true },
              });
              for (const row of removed) removedStoragePaths.push(String(row.storagePath));
              await client.productImage.deleteMany({
                where: { variantId: { in: variantIds }, imageType: "variant" },
              });
              for (const variantId of variantIds) {
                await client.productImage.create({
                  data: {
                    productId: data.productId,
                    variantId,
                    url: image.url,
                    storagePath: image.storagePath,
                    imageType: "variant",
                    sortOrder: 0,
                  },
                });
              }
            }
          }
        }

        // 4. Main image replaces existing main images.
        if (data.mainImage) {
          const removed = await client.productImage.findMany({
            where: { productId: data.productId, imageType: "main" },
            select: { storagePath: true },
          });
          for (const row of removed) removedStoragePaths.push(String(row.storagePath));
          await client.productImage.deleteMany({
            where: { productId: data.productId, imageType: "main" },
          });
          await client.productImage.create({
            data: {
              productId: data.productId,
              url: data.mainImage.url,
              storagePath: data.mainImage.storagePath,
              imageType: "main",
              sortOrder: 0,
              isDefault: true,
            },
          });
        }

        // 5. New gallery images.
        if (data.imageUrls) {
          for (const image of data.imageUrls) {
            await client.productImage.create({
              data: {
                productId: data.productId,
                url: image.url,
                storagePath: image.storagePath,
                imageType: "gallery",
                sortOrder: image.sortOrder,
              },
            });
          }
        }

        // 6. Per-size variant prices (applies to sizes present after restructure).
        if (data.variantPrices) {
          const allVariants = await client.productVariant.findMany({
            where: { productId: data.productId, deletedAt: null },
            select: { id: true, size: true, stockQuantity: true },
          });
          for (const variant of allVariants) {
            const price = data.variantPrices[String(variant.size)];
            await client.productVariant.update({
              where: { id: variant.id },
              data: { price: price ?? null },
            });
          }
        }

        // 7. Total stock redistribution over active combos.
        if (data.stockQuantity !== undefined && (stockChanged || combosChanged)) {
          const liveVariants = await client.productVariant.findMany({
            where: { productId: data.productId, deletedAt: null },
            select: { id: true, size: true, compressionLevel: true },
          });
          const activeVariants = hasVariantConfig
            ? liveVariants.filter((v: Row) =>
                desiredCombos.has(`${v.size}:${v.compressionLevel}`),
              )
            : liveVariants;
          if (activeVariants.length > 0) {
            const stockByVariant = distributeTotalStock(
              data.stockQuantity,
              activeVariants.length,
            );
            for (let i = 0; i < activeVariants.length; i += 1) {
              await client.productVariant.update({
                where: { id: activeVariants[i].id },
                data: { stockQuantity: stockByVariant[i] },
              });
            }
          }
        }

        // 8. Scalar fields.
        const scalars: Row = {};
        if (data.name !== undefined) scalars.name = data.name;
        if (data.shortDescription !== undefined) scalars.shortDescription = data.shortDescription;
        if (data.description !== undefined) scalars.description = data.description;
        if (data.basePrice !== undefined) scalars.basePrice = data.basePrice;
        if (data.compareAtPrice !== undefined) scalars.compareAtPrice = data.compareAtPrice;
        if (data.status !== undefined) scalars.status = data.status;

        const updated = await client.product.update({
          where: { id: data.productId },
          data: scalars,
        });
        return {
          id: String(updated.id),
          slug: String(updated.slug),
          previousStatus: String(product.status),
        };
      });

      if (removedStoragePaths.length > 0) {
        await removeObjects(STORAGE_BUCKETS.productImages, removedStoragePaths).catch(
          () => undefined,
        );
      }

      const meta = await getRequestMeta();
      await writeAuditLog({
        actorId: user.id,
        actorRole: user.role,
        action: "products.update",
        entity: "Product",
        entityId: result.id,
        before: { status: result.previousStatus },
        after: {
          ...(data.name ? { name: data.name } : {}),
          ...(data.status ? { status: data.status } : {}),
          ...(data.stockQuantity !== undefined ? { stockQuantity: data.stockQuantity } : {}),
        },
        ...meta,
      });

      revalidateProduct(result.id, result.slug);
      return { id: result.id, slug: result.slug, status: data.status ?? result.previousStatus };
    },
  );
}

/** Set product status (DRAFT/ACTIVE/ARCHIVED). */
export async function setProductStatusAction(
  input: z.infer<typeof setProductStatusSchema>,
) {
  return withAdminAction(
    { schema: setProductStatusSchema, data: input },
    async ({ user }, data) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const db = prisma as any;
      const product = await db.product.findUnique({
        where: { id: data.productId },
        select: { id: true, slug: true, status: true, deletedAt: true },
      });
      if (!product || product.deletedAt) {
        throw new ActionError(ERROR_CODES.NOT_FOUND, "Product not found.");
      }
      await db.product.update({
        where: { id: data.productId },
        data: { status: data.status },
      });

      const meta = await getRequestMeta();
      await writeAuditLog({
        actorId: user.id,
        actorRole: user.role,
        action: "products.status",
        entity: "Product",
        entityId: data.productId,
        before: { status: String(product.status) },
        after: { status: data.status },
        ...meta,
      });

      revalidateProduct(data.productId, String(product.slug));
      return { id: data.productId, status: data.status };
    },
  );
}

/**
 * Delete a product permanently (legacy). Refused when order history
 * references it (OrderItem FK is restrictive) — archive instead.
 * Storage objects are removed best-effort after the DB delete.
 */
export async function deleteProductAction(input: z.infer<typeof deleteProductSchema>) {
  return withAdminAction(
    { schema: deleteProductSchema, data: input },
    async ({ user }, data) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const db = prisma as any;
      const product = await db.product.findUnique({
        where: { id: data.productId },
        include: { images: { select: { storagePath: true } } },
      });
      if (!product || product.deletedAt) {
        throw new ActionError(ERROR_CODES.NOT_FOUND, "Product not found.");
      }

      const orderItemCount = await db.orderItem.count({
        where: { productId: data.productId },
      });
      if (orderItemCount > 0) {
        throw new ActionError(
          ERROR_CODES.RESOURCE_CONFLICT,
          "This product has order history and can't be deleted. Archive it instead.",
        );
      }

      await db.product.delete({ where: { id: data.productId } });
      const paths = (product.images as Row[]).map((img) => String(img.storagePath));
      if (paths.length > 0) {
        await removeObjects(STORAGE_BUCKETS.productImages, paths).catch(() => undefined);
      }

      const meta = await getRequestMeta();
      await writeAuditLog({
        actorId: user.id,
        actorRole: user.role,
        action: "products.delete",
        entity: "Product",
        entityId: data.productId,
        before: { name: String(product.name), slug: String(product.slug) },
        ...meta,
      });

      revalidateProduct(data.productId, String(product.slug));
      return { id: data.productId };
    },
  );
}

const MAX_PRODUCT_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;

export interface ProductImageUploadResult {
  success: boolean;
  url?: string;
  storagePath?: string;
  error?: string;
}

/**
 * Upload a product image to the public `product-images` bucket
 * (FormData action, admin-only — mirrors the avatar upload pattern).
 * Returns the public URL + storage path for the product form to persist.
 */
export async function uploadProductImageAction(
  formData: FormData,
): Promise<ProductImageUploadResult> {
  try {
    const { getCurrentUser } = await import("@/lib/auth");
    const user = await getCurrentUser();
    if (!user || user.role !== "ADMIN") {
      return { success: false, error: "Admin access required." };
    }

    const file = formData.get("file");
    if (!(file instanceof File) || file.size === 0) {
      return { success: false, error: "Please choose an image file." };
    }
    if (!(ALLOWED_IMAGE_TYPES as readonly string[]).includes(file.type)) {
      return { success: false, error: "Images must be JPEG, PNG, WebP, or GIF." };
    }
    if (file.size > MAX_PRODUCT_IMAGE_BYTES) {
      return { success: false, error: "Image must be 5 MB or smaller." };
    }

    const { getPublicUrl, uploadObject } = await import("@/lib/storage/service");
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const path = `products/${Date.now()}-${safeName}`;
    const body = Buffer.from(await file.arrayBuffer());
    await uploadObject(STORAGE_BUCKETS.productImages, path, body, file.type);

    return {
      success: true,
      url: getPublicUrl(STORAGE_BUCKETS.productImages, path),
      storagePath: path,
    };
  } catch (error) {
    console.error("[admin] product image upload failed:", error);
    return { success: false, error: "We couldn't upload that image. Please try again." };
  }
}
