import "server-only";

import { getCurrentUser, type AuthUser } from "@/lib/auth";
import prisma from "@/lib/db/prisma";

import type { AddressSummary } from "./schemas";

/** Current account profile (null when signed out). Pages should prefer requireUser(). */
export async function getAccountProfile(): Promise<AuthUser | null> {
  return getCurrentUser();
}

/** Non-deleted addresses for a user, default first, newest last. */
export async function getUserAddresses(userId: string): Promise<AddressSummary[]> {
  const rows = (await prisma.address.findMany({
    where: { userId, deletedAt: null },
    orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
  })) as Array<Record<string, unknown>>;

  return rows.map((row) => ({
    id: String(row.id),
    label: (row.label as string | null) ?? null,
    firstName: String(row.firstName),
    lastName: String(row.lastName),
    company: (row.company as string | null) ?? null,
    addressLine1: String(row.addressLine1),
    addressLine2: (row.addressLine2 as string | null) ?? null,
    city: String(row.city),
    state: String(row.state),
    postalCode: String(row.postalCode),
    country: String(row.country),
    phone: (row.phone as string | null) ?? null,
    isDefault: Boolean(row.isDefault),
    isBilling: Boolean(row.isBilling),
    createdAt:
      row.createdAt instanceof Date ? row.createdAt.toISOString() : String(row.createdAt),
  }));
}
