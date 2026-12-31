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
  "inline-flex h-10 min-w-10 items-center justify-center rounded-full border px-3 text-sm font-medium transition-colors";

/** Prev/numbers/next pagination for the shop grid. */
export function Pagination({ filters, totalPages }: PaginationProps) {
  if (totalPages <= 1) return null;
  const current = filters.page;

  const pages: number[] = [];
  const start = Math.max(1, Math.min(current - 2, totalPages - 4));
  const end = Math.min(totalPages, start + 4);
  for (let p = start; p <= end; p++) pages.push(p);

  return (
    <nav aria-label="Pagination" className="flex items-center justify-center gap-2">
      {current > 1 ? (
        <Link
          href={pageHref(filters, current - 1)}
          className={cn(linkClassName, "border-neutral-300 bg-white text-neutral-800 shadow-sm hover:bg-neutral-50")}
        >
          Previous
        </Link>
      ) : (
        <span className={cn(linkClassName, "cursor-not-allowed border border-neutral-200 text-neutral-300")}>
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
              ? "border-rose-700 bg-rose-700 text-white shadow-sm"
              : "border-neutral-300 bg-white text-neutral-800 shadow-sm hover:bg-neutral-50",
          )}
        >
          {page}
        </Link>
      ))}

      {current < totalPages ? (
        <Link
          href={pageHref(filters, current + 1)}
          className={cn(linkClassName, "border-neutral-300 bg-white text-neutral-800 shadow-sm hover:bg-neutral-50")}
        >
          Next
        </Link>
      ) : (
        <span className={cn(linkClassName, "cursor-not-allowed border border-neutral-200 text-neutral-300")}>
          Next
        </span>
      )}
    </nav>
  );
}
