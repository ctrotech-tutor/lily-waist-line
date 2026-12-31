import Link from "next/link";

import { ROUTES } from "@/lib/config/routes";
import { cn } from "@/lib/utils";

import { buildCatalogSearchParams, type CatalogFilters } from "../filters";

interface PaginationProps {
  filters: CatalogFilters;
  totalPages: number;
}

function pageHref(filters: CatalogFilters, page: number): string {
  const query = buildCatalogSearchParams({ ...filters, page }).toString();
  return query ? `${ROUTES.SHOP}?${query}` : ROUTES.SHOP;
}

const linkClassName =
  "inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border px-3.5 text-sm font-semibold shadow-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 focus-visible:ring-offset-2 focus-visible:ring-offset-porcelain";

/** Prev/numbers/next pagination for the shop grid. */
export function Pagination({ filters, totalPages }: PaginationProps) {
  if (totalPages <= 1) return null;
  const current = filters.page;

  const pages: number[] = [];
  const start = Math.max(1, Math.min(current - 2, totalPages - 4));
  const end = Math.min(totalPages, start + 4);
  for (let p = start; p <= end; p++) pages.push(p);

  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-center gap-2">
      {current > 1 ? (
        <Link
          href={pageHref(filters, current - 1)}
          className={cn(linkClassName, "border-neutral-300 bg-neutral-100 text-neutral-800 hover:-translate-y-px hover:border-rose-300 hover:bg-rose-900 hover:text-rose-200")}
        >
          Previous
        </Link>
      ) : (
        <span aria-disabled="true" className={cn(linkClassName, "cursor-not-allowed border border-neutral-200 bg-neutral-100 text-neutral-500")}>
          Previous
        </span>
      )}

      {pages.map((page) => (
        <Link
          key={page}
          href={pageHref(filters, page)}
          aria-current={page === current ? "page" : undefined}
          className={cn(
            linkClassName,
            page === current
              ? "border-rose-800 bg-rose-800 text-white shadow-soft"
              : "border-neutral-300 bg-neutral-100 text-neutral-800 hover:-translate-y-px hover:border-rose-300 hover:bg-rose-900 hover:text-rose-200",
          )}
        >
          {page}
        </Link>
      ))}

      {current < totalPages ? (
        <Link
          href={pageHref(filters, current + 1)}
          className={cn(linkClassName, "border-neutral-300 bg-neutral-100 text-neutral-800 hover:-translate-y-px hover:border-rose-300 hover:bg-rose-900 hover:text-rose-200")}
        >
          Next
        </Link>
      ) : (
        <span aria-disabled="true" className={cn(linkClassName, "cursor-not-allowed border border-neutral-200 bg-neutral-100 text-neutral-500")}>
          Next
        </span>
      )}
    </nav>
  );
}
