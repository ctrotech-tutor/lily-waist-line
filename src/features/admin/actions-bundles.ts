"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { nextAvailableSlug } from "@/features/admin/slug";
import { ROUTES } from "@/lib/config/routes";
import prisma from "@/lib/db/prisma";
import { ActionError, ERROR_CODES, withAdminAction } from "@/lib/security";

const bundleFieldsSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  description: z.string().trim().max(500).nullable().optional(),
  discountPercent: z.number().int().min(1).max(90),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().min(0).max(999).default(0),
  productIds: z.array(z.string().min(1)).min(2, "Pick at least two trainers").max(20),
});

const createBundleSchema = bundleFieldsSchema.required({ isActive: true, sortOrder: true });
const updateBundleSchema = bundleFieldsSchema.extend({
  bundleId: z.string().min(1, "Bundle is required"),
});
const deleteBundleSchema = z.object({ bundleId: z.string().min(1, "Bundle is required") });

export type CreateBundleInput = z.infer<typeof createBundleSchema>;
export type UpdateBundleInput = z.infer<typeof updateBundleSchema>;

function revalidateBundlePaths() {
  revalidatePath(ROUTES.ADMIN_BUNDLES);
  revalidatePath(ROUTES.HOME);
  revalidatePath(ROUTES.SHOP);
}

/** Verify every productId exists and is ACTIVE; returns unique ids. */
async function requireActiveProducts(productIds: string[]): Promise<string[]> {
  const unique = [...new Set(productIds)];
  const rows = (await prisma.product.findMany({
    where: { id: { in: unique }, status: "ACTIVE", deletedAt: null },
    select: { id: true },
  })) as unknown as Array<{ id: string }>;
  if (rows.length !== unique.length) {
    throw new ActionError(
      ERROR_CODES.VALIDATION_ERROR,
      "Every item in a bundle must be a live product. Refresh and pick again.",
    );
  }
  return unique;
}

export async function createBundleAction(input: CreateBundleInput) {
  return withAdminAction(
    {
      schema: createBundleSchema,
      data: input,
      audit: { action: "bundles.create", entity: "Bundle" },
    },
    async (_ctx, data) => {
      const productIds = await requireActiveProducts(data.productIds);
      const taken = new Set(
        (
          (await prisma.bundle.findMany({ select: { slug: true } })) as unknown as Array<{
            slug: string;
          }>
        ).map((row) => row.slug),
      );
      const slug = nextAvailableSlug(data.name, taken);

      const bundle = (await prisma.bundle.create({
        data: {
          name: data.name,
          slug,
          description: data.description ?? null,
          discountPercent: data.discountPercent,
          isActive: data.isActive,
          sortOrder: data.sortOrder,
          products: { create: productIds.map((productId) => ({ productId })) },
        },
        select: { id: true, slug: true },
      })) as unknown as { id: string; slug: string };

      revalidateBundlePaths();
      return { bundleId: bundle.id, slug: bundle.slug };
    },
  );
}

export async function updateBundleAction(input: UpdateBundleInput) {
  return withAdminAction(
    {
      schema: updateBundleSchema,
      data: input,
      audit: { action: "bundles.update", entity: "Bundle", entityId: input.bundleId },
    },
    async (_ctx, data) => {
      const productIds = await requireActiveProducts(data.productIds);
      const edited = await prisma.$transaction(async (tx) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const client = tx as any;
        const existing = await client.bundle.findUnique({
          where: { id: data.bundleId },
          select: { id: true },
        });
        if (!existing) {
          throw new ActionError(ERROR_CODES.NOT_FOUND, "Bundle not found.");
        }
        await client.bundle.update({
          where: { id: data.bundleId },
          data: {
            name: data.name,
            description: data.description ?? null,
            discountPercent: data.discountPercent,
            isActive: data.isActive,
            sortOrder: data.sortOrder,
          },
        });
        await client.bundleProduct.deleteMany({ where: { bundleId: data.bundleId } });
        await client.bundleProduct.createMany({
          data: productIds.map((productId) => ({ bundleId: data.bundleId, productId })),
        });
        return { bundleId: data.bundleId };
      });

      revalidateBundlePaths();
      return edited;
    },
  );
}

export async function deleteBundleAction(input: { bundleId: string }) {
  return withAdminAction(
    {
      schema: deleteBundleSchema,
      data: input,
      audit: { action: "bundles.delete", entity: "Bundle", entityId: input.bundleId },
    },
    async (_ctx, data) => {
      const existing = (await prisma.bundle.findUnique({
        where: { id: data.bundleId },
        select: { id: true },
      })) as unknown as { id: string } | null;
      if (!existing) throw new ActionError(ERROR_CODES.NOT_FOUND, "Bundle not found.");
      await prisma.bundle.delete({ where: { id: data.bundleId } });
      revalidateBundlePaths();
      return { bundleId: data.bundleId };
    },
  );
}
