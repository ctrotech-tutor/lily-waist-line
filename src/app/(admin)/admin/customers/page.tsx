import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Search, Users } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { AdminEmptyState, AdminPageHeader } from "@/features/admin/components/admin-kit";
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
      <AdminPageHeader
        eyebrow="People"
        title="Customers"
        description={`${result.total} ${result.total === 1 ? "customer" : "customers"}`}
      />

      <form method="get" action={ROUTES.ADMIN_CUSTOMERS} className="flex flex-wrap items-center gap-3 rounded-[1.35rem] border border-rose-800/80 bg-neutral-100 p-3 shadow-card">
        <div className="relative min-w-56 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-neutral-500" aria-hidden />
          <Input name="q" defaultValue={params.q ?? ""} placeholder="Search name or email…" className="pl-9" />
        </div>
        <button type="submit" className={buttonVariants()}>
          Search
        </button>
      </form>

      {result.customers.length === 0 ? (
        <AdminEmptyState
          icon={Users}
          title="No customers found"
          description="Customers appear here after signing up."
        />
      ) : (
        <Card className="overflow-hidden border-rose-800/80 shadow-card">
          <CardContent className="p-0">
            <ul className="divide-y divide-rose-100/70">
              {result.customers.map((customer) => (
                <li key={customer.id}>
                  <Link
                    href={`${ROUTES.ADMIN_CUSTOMERS}/${customer.id}`}
                    className="group flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3.5 transition-colors hover:bg-rose-900/60"
                  >
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-rose-900 font-serif text-base font-semibold text-rose-200 ring-1 ring-rose-200/70" aria-hidden>
                      {customer.fullName
                        .split(/\s+/)
                        .filter(Boolean)
                        .slice(0, 2)
                        .map((part) => part[0]?.toUpperCase())
                        .join("")}
                    </span>
                    <span className="min-w-44 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold tracking-tight text-neutral-950 group-hover:text-rose-950">
                          {customer.fullName}
                        </span>
                        {!customer.emailVerified && (
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-950 ring-1 ring-amber-300/70">
                            Unverified
                          </span>
                        )}
                      </span>
                      <span className="block truncate text-xs text-neutral-500">{customer.email}</span>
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
                    <span className="font-serif text-lg font-semibold tracking-tight text-rose-950">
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
          <span className="rounded-full border border-rose-800 bg-neutral-100 px-3.5 py-1.5 text-sm font-semibold text-neutral-700 shadow-sm">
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
