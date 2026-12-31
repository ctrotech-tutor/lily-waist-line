import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Download, PackageSearch, Search } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { AdminEmptyState, AdminPageHeader } from "@/features/admin/components/admin-kit";
import { getAdminOrders } from "@/features/admin/queries-orders";
import { formatPrice } from "@/features/catalog/pricing";
import {
  FulfillmentStatusBadge,
  PaymentStatusBadge,
} from "@/features/orders/components/status-badges";
import { requireAdminPage } from "@/features/admin/guards";
import { ROUTES } from "@/lib/config/routes";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Admin orders" };
export const dynamic = "force-dynamic";

const PAGE_SIZE = 20;

const PAYMENT_OPTIONS = ["", "PENDING", "PAID", "REJECTED"] as const;
const FULFILLMENT_OPTIONS = ["", "PENDING", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"] as const;

interface AdminOrdersPageProps {
  searchParams: Promise<{
    q?: string;
    paymentStatus?: string;
    fulfillmentStatus?: string;
    page?: string;
  }>;
}

function buildHref(params: Record<string, string | number | undefined>): string {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "" && value !== 1) qs.set(key, String(value));
  }
  const query = qs.toString();
  return query ? `${ROUTES.ADMIN_ORDERS}?${query}` : ROUTES.ADMIN_ORDERS;
}

export default async function AdminOrdersPage({ searchParams }: AdminOrdersPageProps) {
  await requireAdminPage();
  const params = await searchParams;

  const page = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);
  const result = await getAdminOrders({
    q: params.q?.trim() || undefined,
    paymentStatus: params.paymentStatus || undefined,
    fulfillmentStatus: params.fulfillmentStatus || undefined,
    page,
    pageSize: PAGE_SIZE,
  }).catch(() => ({ orders: [], total: 0, page, pageSize: PAGE_SIZE, totalPages: 1 }));

  const filter = {
    q: params.q ?? "",
    paymentStatus: params.paymentStatus ?? "",
    fulfillmentStatus: params.fulfillmentStatus ?? "",
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Sales"
        title="Orders"
        description={`${result.total} ${result.total === 1 ? "order" : "orders"} total`}
        actions={
          <a href="/api/admin/orders/export" className={buttonVariants({ variant: "outline" })}>
            <Download aria-hidden /> Export CSV
          </a>
        }
      />

      <form method="get" action={ROUTES.ADMIN_ORDERS} className="flex flex-wrap items-center gap-3 rounded-[1.35rem] border border-rose-800/80 bg-neutral-100 p-3 shadow-card">
        <div className="relative min-w-56 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-neutral-500" aria-hidden />
          <Input
            name="q"
            defaultValue={filter.q}
            placeholder="Search order number, email or name…"
            className="pl-9"
          />
        </div>
        <select
          name="paymentStatus"
          defaultValue={filter.paymentStatus}
          aria-label="Payment status"
          className="h-11 rounded-2xl border border-neutral-300 bg-neutral-100 px-3.5 text-sm font-medium shadow-sm transition-all hover:border-rose-300 focus-visible:border-rose-400 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-rose-400/30"
        >
          {PAYMENT_OPTIONS.map((option) => (
            <option key={option || "all"} value={option}>
              {option ? `Payment: ${option.toLowerCase()}` : "All payments"}
            </option>
          ))}
        </select>
        <select
          name="fulfillmentStatus"
          defaultValue={filter.fulfillmentStatus}
          aria-label="Fulfillment status"
          className="h-11 rounded-2xl border border-neutral-300 bg-neutral-100 px-3.5 text-sm font-medium shadow-sm transition-all hover:border-rose-300 focus-visible:border-rose-400 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-rose-400/30"
        >
          {FULFILLMENT_OPTIONS.map((option) => (
            <option key={option || "all"} value={option}>
              {option ? `Fulfillment: ${option.toLowerCase()}` : "All fulfillment"}
            </option>
          ))}
        </select>
        <button type="submit" className={buttonVariants()}>
          Filter
        </button>
      </form>

      {result.orders.length === 0 ? (
        <AdminEmptyState
          icon={PackageSearch}
          title="No orders match"
          description="Try clearing the search or filters."
        />
      ) : (
        <Card className="overflow-hidden border-rose-800/80 shadow-card">
          <CardContent className="p-0">
            <ul className="divide-y divide-rose-100/70">
              {result.orders.map((order) => (
                <li key={order.id}>
                  <Link
                    href={`/admin/orders/${order.id}`}
                    className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3.5 transition-colors hover:bg-rose-900/60"
                  >
                    <span className="min-w-40">
                      <span className="block font-semibold tracking-tight text-neutral-950">{order.orderNumber}</span>
                      <span className="block text-xs text-neutral-500">
                        {new Date(order.createdAt).toLocaleString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                          hour: "numeric",
                          minute: "2-digit",
                        })}
                      </span>
                    </span>
                    <span className="min-w-44 flex-1">
                      <span className="block text-sm font-medium text-neutral-900">{order.user.fullName}</span>
                      <span className="block truncate text-xs text-neutral-500">{order.user.email}</span>
                    </span>
                    <span className="text-sm text-neutral-500">
                      {order.itemCount} {order.itemCount === 1 ? "item" : "items"}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <PaymentStatusBadge status={order.paymentStatus} />
                      <FulfillmentStatusBadge status={order.fulfillmentStatus} />
                    </span>
                    <span className="font-serif text-lg font-semibold tracking-tight text-rose-950">
                      {formatPrice(order.total, order.currency)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {result.totalPages > 1 && (
        <nav aria-label="Pagination" className="flex items-center justify-between">
          <span className="rounded-full border border-rose-800 bg-neutral-100 px-3.5 py-1.5 text-sm font-semibold text-neutral-700 shadow-sm">
            Page {result.page} of {result.totalPages}
          </span>
          <div className="flex gap-2">
            {result.page > 1 ? (
              <Link
                href={buildHref({ ...filter, page: result.page - 1 })}
                className={cn(buttonVariants({ variant: "outline", size: "sm"}))}
              >
                <ChevronLeft className="size-4" aria-hidden /> Previous
              </Link>
            ) : (
              <span className={cn(buttonVariants({ variant: "outline", size: "sm" }), "pointer-events-none opacity-40")}>
                <ChevronLeft className="size-4" aria-hidden /> Previous
              </span>
            )}
            {result.page < result.totalPages ? (
              <Link
                href={buildHref({ ...filter, page: result.page + 1 })}
                className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
              >
                Next <ChevronRight className="size-4" aria-hidden />
              </Link>
            ) : (
              <span className={cn(buttonVariants({ variant: "outline", size: "sm" }), "pointer-events-none opacity-40")}>
                Next <ChevronRight className="size-4" aria-hidden />
              </span>
            )}
          </div>
        </nav>
      )}
    </div>
  );
}
