"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/config/routes";

import {
  buildCatalogSearchParams,
  hasActiveFilters,
  type AvailabilityFilter,
  type CatalogFilters,
  type CatalogSort,
} from "../filters";
import type { CatalogFacets } from "../types";

interface ShopFiltersProps {
  filters: CatalogFilters;
  facets: CatalogFacets;
}

const selectClassName =
  "h-11 rounded-full border border-neutral-300 bg-neutral-100 px-4 text-sm font-medium text-neutral-900 shadow-sm transition-all hover:border-rose-300 focus-visible:outline-none focus-visible:border-rose-400 focus-visible:ring-4 focus-visible:ring-rose-400/30";

const labelClassName = "text-xs font-medium uppercase tracking-wide text-neutral-500";

/**
 * Shop filter bar. Every change pushes new URL search params (page resets
 * to 1); the server page re-renders with fresh results. Sorts by the
 * effective displayed price (see pricing.ts).
 */
export function ShopFilters({ filters, facets }: ShopFiltersProps) {
  const router = useRouter();
  const [searchInput, setSearchInput] = React.useState(filters.q ?? "");

  const pushFilters = React.useCallback(
    (partial: Partial<CatalogFilters>) => {
      const params = buildCatalogSearchParams({ ...filters, ...partial, page: 1 });
      const query = params.toString();
      router.push(query ? `${ROUTES.SHOP}?${query}` : ROUTES.SHOP, { scroll: false });
    },
    [filters, router],
  );

  const submitSearch = (event: React.FormEvent) => {
    event.preventDefault();
    pushFilters({ q: searchInput.trim() || undefined });
  };

  return (
    <div className="space-y-4 rounded-[1.75rem] border border-neutral-200/80 bg-neutral-100 p-4 shadow-card sm:p-5">
      <form onSubmit={submitSearch} role="search" className="flex gap-2">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-neutral-500"
            aria-hidden
          />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search waist trainers…"
            aria-label="Search products"
            className="h-11 w-full rounded-full border border-neutral-300 bg-porcelain pl-10 pr-4 text-sm shadow-sm transition-all placeholder:text-neutral-500 hover:border-rose-300 focus-visible:border-rose-400 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-rose-400/30"
          />
        </div>
        <Button type="submit" variant="secondary">Search</Button>
      </form>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="space-y-1.5">
          <label htmlFor="filter-sort" className={labelClassName}>Sort by</label>
          <select
            id="filter-sort"
            className={selectClassName + " w-full"}
            value={filters.sort}
            onChange={(e) => pushFilters({ sort: e.target.value as CatalogSort })}
          >
            <option value="featured">Featured</option>
            <option value="newest">Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="filter-size" className={labelClassName}>Size</label>
          <select
            id="filter-size"
            className={selectClassName + " w-full"}
            value={filters.size ?? ""}
            onChange={(e) => pushFilters({ size: e.target.value || undefined })}
          >
            <option value="">All sizes</option>
            {facets.sizes.map((size) => (
              <option key={size} value={size}>{size}</option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="filter-compression" className={labelClassName}>Compression</label>
          <select
            id="filter-compression"
            className={selectClassName + " w-full"}
            value={filters.compression ?? ""}
            onChange={(e) => pushFilters({ compression: e.target.value || undefined })}
          >
            <option value="">All levels</option>
            {facets.compressions.map((level) => (
              <option key={level} value={level}>{level}</option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="filter-availability" className={labelClassName}>Availability</label>
          <select
            id="filter-availability"
            className={selectClassName + " w-full"}
            value={filters.availability ?? ""}
            onChange={(e) =>
              pushFilters({
                availability: (e.target.value || undefined) as AvailabilityFilter | undefined,
              })
            }
          >
            <option value="">Any availability</option>
            <option value="in-stock">In stock</option>
            <option value="low-stock">Low stock</option>
            <option value="out-of-stock">Out of stock</option>
          </select>
        </div>
      </div>

      {hasActiveFilters(filters) && (
        <div>
          <button
            type="button"
            onClick={() => {
              setSearchInput("");
              router.push(ROUTES.SHOP, { scroll: false });
            }}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-rose-300 underline-offset-4 hover:bg-rose-900 hover:underline"
          >
            <X className="size-3.5" aria-hidden /> Clear all filters
          </button>
        </div>
      )}
    </div>
  );
}
