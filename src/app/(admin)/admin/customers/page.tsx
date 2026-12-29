import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { requireAdminPage } from "@/features/admin/guards";
import { getAdminCustomers } from "@/features/admin/queries-customers";
import { formatPrice } from "@/features/catalog/pricing";
import { ROUTES } from "@/lib/config/routes";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Admin customers" };
export const dynamic = "force-dynamic";

const PAGE_SIZE = 20;

interface AdminCustomersPageProps {
  searchParams: Promise<{ q?: string; page?: string }>;
}

function buildHref(params: Record<string, string | number | undefined>): string {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "" && value !== 1) qs.set(key, String(value));
  }
  const query = qs.toString();
  return query ? `${ROUTES.ADMIN_CUSTOMERS}?${query}` : ROUTES.ADMIN_CUSTOMERS;
}

export default async function AdminCustomersPage({ searchParams }: AdminCustomersPageProps) {
  await requireAdminPage();
  const params = await searchParams;

  const page = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);
  const result = await getAdminCustomers({
    q: params.q?.trim() || undefined,
    page,
    pageSize: PAGE_SIZE,
  }).catch(() => ({ customers: [], total: 0, page, pageSize: PAGE_SIZE, totalPages: 1 }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl text-neutral-950">Customers</h1>
        <p className="mt-1 text-sm text-neutral-500">
          {result.total} {result.total === 1 ? "customer" : "customers"}
        </p>
      </div>

      <form method="get" action={ROUTES.ADMIN_CUSTOMERS} className="flex flex-wrap gap-3">
        <div className="relative min-w-56 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-neutral-400" aria-hidden />
          <Input name="q" defaultValue={params.q ?? ""} placeholder="Search name or email…" className="pl-9" />
        </div>
        <button type="submit" className={buttonVariants()}>
          Search
        </button>
      </form>

      {result.customers.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-neutral-300 bg-white px-6 py-14 text-center">
          <p className="font-medium text-neutral-900">No customers found</p>
          <p className="mt-1 text-sm text-neutral-500">Customers appear here after signing up.</p>
        </div>
      ) : (
        <Card>
          <CardContent className="p-0">
            <ul className="divide-y divide-neutral-100">
              {result.customers.map((customer) => (
                <li key={customer.id}>
                  <Link
                    href={`${ROUTES.ADMIN_CUSTOMERS}/${customer.id}`}
                    className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3.5 transition-colors hover:bg-neutral-50"
                  >
                    <span className="min-w-44 flex-1">
                      <span className="block font-semibold text-neutral-950">{customer.fullName}</span>
                      <span className="block truncate text-xs text-neutral-500">
                        {customer.email}
                        {customer.emailVerified ? "" : " · unverified"}
                      </span>
                    </span>
                    <span className="text-sm text-neutral-500">
                      {customer.orderCount} {customer.orderCount === 1 ? "order" : "orders"}
                    </span>
                    <span className="text-sm text-neutral-500">
                      {customer.loyaltyPoints.toLocaleString()} pts
                    </span>
                    <span className="text-sm text-neutral-500">
                      Joined{" "}
                      {new Date(customer.createdAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </span>
                    <span className="font-semibold text-neutral-950">
                      {formatPrice(customer.totalSpent)} spent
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
          <span className="text-sm text-neutral-500">
            Page {result.page} of {result.totalPages}
          </span>
          <div className="flex gap-2">
            {result.page > 1 ? (
              <Link
                href={buildHref({ q: params.q ?? "", page: result.page - 1 })}
                className={buttonVariants({ variant: "outline", size: "sm" })}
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
                href={buildHref({ q: params.q ?? "", page: result.page + 1 })}
                className={buttonVariants({ variant: "outline", size: "sm" })}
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
