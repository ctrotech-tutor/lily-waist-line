"use server";

import { revalidatePath } from "next/cache";

import { ROUTES } from "@/lib/config/routes";
import prisma from "@/lib/db/prisma";
import {
  ActionError,
  assertOwnership,
  ERROR_CODES,
  withUserAction,
} from "@/lib/security";

import {
  addressIdSchema,
  createAddressSchema,
  updateAddressSchema,
  type AddressIdInput,
  type CreateAddressInput,
  type UpdateAddressInput,
} from "./schemas";

/**
 * Address-book mutations. All go through withUserAction (auth + Zod +
 * audit); ownership is asserted against the loaded row before any write.
 * Deletes are soft (deletedAt) so order history stays intact.
 */

function nullIfEmpty(value?: string): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function revalidateAddresses(): void {
  revalidatePath(ROUTES.ADDRESSES);
  revalidatePath(ROUTES.ACCOUNT);
  revalidatePath(ROUTES.CHECKOUT);
}

export async function createAddressAction(input: CreateAddressInput) {
  return withUserAction(
    {
      schema: createAddressSchema,
      data: input,
      requireVerified: true,
      audit: { action: "account.address.create", entity: "Address" },
    },
    async ({ user }, data) => {
      const created = await prisma.$transaction(async (tx: never) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const client = tx as any;
        if (data.isDefault) {
          await client.address.updateMany({
            where: { userId: user.id, isDefault: true },
            data: { isDefault: false },
          });
        }
        return client.address.create({
          data: {
            userId: user.id,
            label: nullIfEmpty(data.label),
            firstName: data.firstName,
            lastName: data.lastName,
            company: nullIfEmpty(data.company),
            addressLine1: data.addressLine1,
            addressLine2: nullIfEmpty(data.addressLine2),
            city: data.city,
            state: data.state,
            postalCode: data.postalCode,
            country: data.country,
            phone: nullIfEmpty(data.phone),
            isDefault: data.isDefault,
            isBilling: data.isBilling,
          },
        });
      });

      revalidateAddresses();
      return { id: (created as { id: string }).id };
    },
  );
}

export async function updateAddressAction(input: UpdateAddressInput) {
  return withUserAction(
    {
      schema: updateAddressSchema,
      data: input,
      requireVerified: true,
      audit: { action: "account.address.update", entity: "Address", entityId: input.id },
    },
    async ({ user }, data) => {
      await prisma.$transaction(async (tx: never) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const client = tx as any;

        const existing = await client.address.findUnique({ where: { id: data.id } });
        if (!existing || existing.deletedAt) {
          throw new ActionError(ERROR_CODES.NOT_FOUND, "Address not found.");
        }
        assertOwnership(existing.userId, user);

        if (data.isDefault && !existing.isDefault) {
          await client.address.updateMany({
            where: { userId: user.id, isDefault: true, id: { not: data.id } },
            data: { isDefault: false },
          });
        }

        await client.address.update({
          where: { id: data.id },
          data: {
            label: nullIfEmpty(data.label),
            firstName: data.firstName,
            lastName: data.lastName,
            company: nullIfEmpty(data.company),
            addressLine1: data.addressLine1,
            addressLine2: nullIfEmpty(data.addressLine2),
            city: data.city,
            state: data.state,
            postalCode: data.postalCode,
            country: data.country,
            phone: nullIfEmpty(data.phone),
            isDefault: data.isDefault,
            isBilling: data.isBilling,
          },
        });
      });

      revalidateAddresses();
      return { id: data.id };
    },
  );
}

export async function deleteAddressAction(input: AddressIdInput) {
  return withUserAction(
    {
      schema: addressIdSchema,
      data: input,
      requireVerified: true,
      audit: { action: "account.address.delete", entity: "Address", entityId: input.id },
    },
    async ({ user }, data) => {
      await prisma.$transaction(async (tx: never) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const client = tx as any;

        const existing = await client.address.findUnique({ where: { id: data.id } });
        if (!existing || existing.deletedAt) {
          throw new ActionError(ERROR_CODES.NOT_FOUND, "Address not found.");
        }
        assertOwnership(existing.userId, user);

        const activeOrder = await client.order.findFirst({
          where: {
            addressId: data.id,
            fulfillmentStatus: { notIn: ["DELIVERED", "CANCELLED"] },
          },
          select: { id: true },
        });
        if (activeOrder) {
          throw new ActionError(
            ERROR_CODES.RESOURCE_CONFLICT,
            "This address is used by an active order and can't be deleted.",
          );
        }

        await client.address.update({
          where: { id: data.id },
          data: { deletedAt: new Date(), isDefault: false },
        });

        // If the deleted address was the default, promote the oldest remaining.
        if (existing.isDefault) {
          const replacement = await client.address.findFirst({
            where: { userId: user.id, deletedAt: null },
            orderBy: { createdAt: "asc" },
            select: { id: true },
          });
          if (replacement) {
            await client.address.update({
              where: { id: replacement.id },
              data: { isDefault: true },
            });
          }
        }
      });

      revalidateAddresses();
      return { id: data.id };
    },
  );
}

export async function setDefaultAddressAction(input: AddressIdInput) {
  return withUserAction(
    {
      schema: addressIdSchema,
      data: input,
      requireVerified: true,
      audit: { action: "account.address.setDefault", entity: "Address", entityId: input.id },
    },
    async ({ user }, data) => {
      await prisma.$transaction(async (tx: never) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const client = tx as any;

        const existing = await client.address.findUnique({ where: { id: data.id } });
        if (!existing || existing.deletedAt) {
          throw new ActionError(ERROR_CODES.NOT_FOUND, "Address not found.");
        }
        assertOwnership(existing.userId, user);
        if (existing.isDefault) return;

        await client.address.updateMany({
          where: { userId: user.id, isDefault: true, id: { not: data.id } },
          data: { isDefault: false },
        });
        await client.address.update({
          where: { id: data.id },
          data: { isDefault: true },
        });
      });

      revalidateAddresses();
      return { id: data.id };
    },
  );
}
