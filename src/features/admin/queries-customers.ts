import "server-only";

import { moneyToNumber } from "@/features/catalog/pricing";
import prisma from "@/lib/db/prisma";

type Row = Record<string, unknown>;

function iso(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  return value instanceof Date ? value.toISOString() : String(value);
}

export interface AdminCustomerListItem {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  emailVerified: boolean;
  orderCount: number;
  totalSpent: number;
  loyaltyPoints: number;
  createdAt: string;
}

export interface AdminCustomersResult {
  customers: AdminCustomerListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface AdminCustomersFilters {
  q?: string;
  page: number;
  pageSize: number;
}

/** Paginated customer list (CUSTOMER role, non-deleted) with spend stats. */
export async function getAdminCustomers(
  filters: AdminCustomersFilters,
): Promise<AdminCustomersResult> {
  const where: Row = { role: "CUSTOMER", deletedAt: null };
  if (filters.q) {
    where.OR = [
      { fullName: { contains: filters.q, mode: "insensitive" } },
      { email: { contains: filters.q, mode: "insensitive" } },
    ];
  }

  const [rows, total] = await Promise.all([
    prisma.user.findMany({
      where: where as never,
      include: {
        orders: { select: { total: true, paymentStatus: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (filters.page - 1) * filters.pageSize,
      take: filters.pageSize,
    }) as unknown as Promise<Row[]>,
    prisma.user.count({ where: where as never }) as unknown as Promise<number>,
  ]);

  const customers: AdminCustomerListItem[] = rows.map((row) => {
    const orders = (row.orders as Row[] | undefined) ?? [];
    return {
      id: String(row.id),
      fullName: String(row.fullName),
      email: String(row.email),
      phone: (row.phone as string | null) ?? null,
      emailVerified: Boolean(row.emailVerified),
      orderCount: orders.length,
      totalSpent: orders
        .filter((order) => order.paymentStatus === "PAID")
        .reduce((sum, order) => sum + moneyToNumber(order.total), 0),
      loyaltyPoints: Math.max(0, Math.floor(Number(row.loyaltyPoints ?? 0))),
      createdAt: iso(row.createdAt) ?? "",
    };
  });

  return {
    customers,
    total,
    page: filters.page,
    pageSize: filters.pageSize,
    totalPages: Math.max(1, Math.ceil(total / filters.pageSize)),
  };
}

export interface AdminCustomerOrder {
  id: string;
  orderNumber: string;
  createdAt: string;
  paymentStatus: string;
  fulfillmentStatus: string;
  total: number;
  itemCount: number;
}

export interface AdminCustomerLoyaltyTransaction {
  id: string;
  type: string;
  points: number;
  balanceAfter: number;
  note: string | null;
  createdAt: string;
}

export interface AdminCustomerDetail {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  emailVerified: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  stats: {
    orderCount: number;
    totalSpent: number;
    pendingOrders: number;
    addressCount: number;
  };
  addresses: Array<{
    id: string;
    label: string | null;
    firstName: string;
    lastName: string;
    addressLine1: string;
    addressLine2: string | null;
    city: string;
    state: string;
    postalCode: string;
    country: string;
    phone: string | null;
    isDefault: boolean;
  }>;
  loyalty: {
    points: number;
    pointsValue: number;
    referralCode: string | null;
    referredById: string | null;
    lastLoyaltyReminderAt: string | null;
    lastReferralInviteAt: string | null;
    transactions: AdminCustomerLoyaltyTransaction[];
  };
  orders: AdminCustomerOrder[];
}

/** Customer profile with addresses + order history (null when missing). */
export async function getAdminCustomerById(
  customerId: string,
): Promise<AdminCustomerDetail | null> {
  const row = (await prisma.user.findUnique({
    where: { id: customerId },
    include: {
      addresses: { where: { deletedAt: null }, orderBy: { createdAt: "asc" } },
      loyaltyTransactions: {
        select: { id: true, type: true, points: true, balanceAfter: true, note: true, createdAt: true },
        orderBy: { createdAt: "desc" },
        take: 20,
      },
      orders: {
        include: { orderItems: { select: { quantity: true } } },
        orderBy: { createdAt: "desc" },
        take: 50,
      },
    },
  })) as unknown as Row | null;
  if (!row || row.deletedAt) return null;

  const orders: AdminCustomerOrder[] = (((row.orders as Row[] | undefined) ?? []) as Row[]).map(
    (order) => ({
      id: String(order.id),
      orderNumber: String(order.orderNumber),
      createdAt: iso(order.createdAt) ?? "",
      paymentStatus: String(order.paymentStatus),
      fulfillmentStatus: String(order.fulfillmentStatus),
      total: moneyToNumber(order.total),
      itemCount: (((order.orderItems as Row[] | undefined) ?? []) as Row[]).reduce(
        (sum, item) => sum + Number(item.quantity ?? 0),
        0,
      ),
    }),
  );

  return {
    id: String(row.id),
    fullName: String(row.fullName),
    email: String(row.email),
    phone: (row.phone as string | null) ?? null,
    emailVerified: Boolean(row.emailVerified),
    isActive: Boolean(row.isActive ?? true),
    createdAt: iso(row.createdAt) ?? "",
    updatedAt: iso(row.updatedAt) ?? "",
    stats: {
      orderCount: orders.length,
      totalSpent: orders
        .filter((order) => order.paymentStatus === "PAID")
        .reduce((sum, order) => sum + order.total, 0),
      pendingOrders: orders.filter((order) => order.paymentStatus === "PENDING").length,
      addressCount: (((row.addresses as Row[] | undefined) ?? []) as Row[]).length,
    },
    addresses: (((row.addresses as Row[] | undefined) ?? []) as Row[]).map((address) => ({
      id: String(address.id),
      label: (address.label as string | null) ?? null,
      firstName: String(address.firstName ?? ""),
      lastName: String(address.lastName ?? ""),
      addressLine1: String(address.addressLine1 ?? ""),
      addressLine2: (address.addressLine2 as string | null) ?? null,
      city: String(address.city ?? ""),
      state: String(address.state ?? ""),
      postalCode: String(address.postalCode ?? ""),
      country: String(address.country ?? ""),
      phone: (address.phone as string | null) ?? null,
      isDefault: Boolean(address.isDefault),
    })),
    loyalty: {
      points: Math.max(0, Math.floor(Number(row.loyaltyPoints ?? 0))),
      pointsValue: Math.max(0, Math.floor(Number(row.loyaltyPoints ?? 0))) / 100,
      referralCode: (row.referralCode as string | null) ?? null,
      referredById: (row.referredById as string | null) ?? null,
      lastLoyaltyReminderAt: iso(row.lastLoyaltyReminderAt),
      lastReferralInviteAt: iso(row.lastReferralInviteAt),
      transactions: (((row.loyaltyTransactions as Row[] | undefined) ?? []) as Row[]).map(
        (tx) => ({
          id: String(tx.id),
          type: String(tx.type ?? ""),
          points: Number(tx.points ?? 0),
          balanceAfter: Number(tx.balanceAfter ?? 0),
          note: (tx.note as string | null) ?? null,
          createdAt: iso(tx.createdAt) ?? "",
        }),
      ),
    },
    orders,
  };
}
