import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Boxes, ChevronLeft, ChevronRight, Plus, Search } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { AdminEmptyState, AdminPageHeader } from "@/features/admin/components/admin-kit";
import { requireAdminPage } from "@/features/admin/guards";
import { ProductRowActions } from "@/features/admin/components/product-row-actions";
import { productStatusClassName } from "@/features/admin/product-status";
import {
  getAdminProducts,
  type AdminStockFilter,
} from "@/features/admin/queries-products";
import { formatPrice } from "@/features/catalog/pricing";
import { ROUTES } from "@/lib/config/routes";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Admin products" };
export const dynamic = "force-dynamic";

const PAGE_SIZE = 20;
const STATUS_OPTIONS = ["", "ACTIVE", "DRAFT", "ARCHIVED"] as const;
const STOCK_OPTIONS = ["", "IN_STOCK", "LOW_STOCK", "OUT_OF_STOCK"] as const;

interface AdminProductsPageProps {
  searchParams: Promise<{
    q?: string;
    status?: string;
    stockFilter?: string;
    page?: string;
  }>;
}

function buildHref(params: Record<string, string | number | undefined>): string {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "" && value !== 1) qs.set(key, String(value));
  }
  const query = qs.toString();
  return query ? `${ROUTES.ADMIN_PRODUCTS}?${query}` : ROUTES.ADMIN_PRODUCTS;
}

export default async function AdminProductsPage({ searchParams }: AdminProductsPageProps) {
  await requireAdminPage();
  const params = await searchParams;

  const stockFilter =
    params.stockFilter === "IN_STOCK" ||
    params.stockFilter === "LOW_STOCK" ||
    params.stockFilter === "OUT_OF_STOCK"
      ? (params.stockFilter as AdminStockFilter)
      : undefined;
  const page = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);

  const result = await getAdminProducts({
    q: params.q?.trim() || undefined,
    status: params.status || undefined,
    stockFilter,
    page,
    pageSize: PAGE_SIZE,
  }).catch(() => ({ products: [], total: 0, page, pageSize: PAGE_SIZE, totalPages: 1 }));

  const filter = {
    q: params.q ?? "",
    status: params.status ?? "",
    stockFilter: params.stockFilter ?? "",
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Catalog"
        title="Products"
        description={`${result.total} ${result.total === 1 ? "product" : "products"}`}
        actions={
          <Link href={`${ROUTES.ADMIN_PRODUCTS}/new`} className={buttonVariants()}>
            <Plus aria-hidden /> New product
          </Link>
        }
      />

      <form method="get" action={ROUTES.ADMIN_PRODUCTS} className="flex flex-wrap items-center gap-3 rounded-[1.35rem] border border-rose-800/80 bg-neutral-100 p-3 shadow-card">
        <div className="relative min-w-56 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-neutral-500" aria-hidden />
          <Input name="q" defaultValue={filter.q} placeholder="Search name or slug…" className="pl-9" />
        </div>
        <select
          name="status"
          defaultValue={filter.status}
          aria-label="Status"
          className="h-11 rounded-2xl border border-neutral-300 bg-neutral-100 px-3.5 text-sm font-medium shadow-sm transition-all hover:border-rose-300 focus-visible:border-rose-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-rose-600/20"
        >
          {STATUS_OPTIONS.map((option) => (
            <option key={option || "all"} value={option}>
              {option ? `Status: ${option.toLowerCase()}` : "All statuses"}
            </option>
          ))}
        </select>
        <select
          name="stockFilter"
          defaultValue={filter.stockFilter}
          aria-label="Stock"
          className="h-11 rounded-2xl border border-neutral-300 bg-neutral-100 px-3.5 text-sm font-medium shadow-sm transition-all hover:border-rose-300 focus-visible:border-rose-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-rose-600/20"
        >
          {STOCK_OPTIONS.map((option) => (
            <option key={option || "all"} value={option}>
              {option
                ? `Stock: ${option.replace("_", " ").toLowerCase()}`
                : "All stock levels"}
            </option>
          ))}
        </select>
        <button type="submit" className={buttonVariants()}>
          Filter
        </button>
      </form>

      {result.products.length === 0 ? (
        <AdminEmptyState
          icon={Boxes}
          title="No products found"
          description="Try another search, or create a product."
        >
          <Link href={`${ROUTES.ADMIN_PRODUCTS}/new`} className={buttonVariants()}>
            <Plus aria-hidden /> New product
          </Link>
        </AdminEmptyState>
      ) : (
        <Card className="overflow-hidden border-rose-800/80 shadow-card">
          <CardContent className="p-0">
            <ul className="divide-y divide-rose-100/70">
              {result.products.map((product) => (
                <li
                  key={product.id}
                  className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3.5 transition-colors hover:bg-rose-900/60"
                >
                  {product.mainImageUrl ? (
                    <Image
                      src={product.mainImageUrl}
                      alt=""
                      width={48}
                      height={48}
                      className="size-12 rounded-xl object-cover ring-1 ring-rose-100"
                    />
                  ) : (
                    <span className="size-12 rounded-xl bg-blush ring-1 ring-rose-100" aria-hidden />
                  )}
                  <span className="min-w-44 flex-1">
                    <Link
                      href={`${ROUTES.ADMIN_PRODUCTS}/${product.id}/edit`}
                      className="font-semibold tracking-tight text-neutral-950 underline-offset-4 hover:text-rose-200 hover:underline"
                    >
                      {product.name}
                    </Link>
                    <span className="block truncate font-mono text-xs text-neutral-500">/{product.slug}</span>
                  </span>
                  <span className={productStatusClassName(product.status)}>{product.status}</span>
                  <span className="text-sm text-neutral-500">
                    {product.variantCount} variants · {product.totalStock} in stock
                  </span>
                  <span className="font-serif text-lg font-semibold tracking-tight text-rose-950">
                    {formatPrice(product.basePrice)}
                    {product.compareAtPrice != null && (
                      <span className="ml-1.5 text-sm font-normal text-neutral-500 line-through">
                        {formatPrice(product.compareAtPrice)}
                      </span>
                    )}
                  </span>
                  <ProductRowActions
                    productId={product.id}
                    status={product.status}
                    hasOrderHistory={product.orderItemCount > 0}
                  />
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
                href={buildHref({ ...filter, page: result.page + 1 })}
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
