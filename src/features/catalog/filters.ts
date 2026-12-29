import { z } from "zod";

/**
 * Shop filter state — parsed from URL search params (server) and
 * serialized back for links/client navigation. Pure + unit-tested.
 *
 * URL params: q, size, compression, availability, sort, page.
 * Sort values keep the legacy names (featured/newest/price_asc/price_desc).
 */
export const SORT_OPTIONS = ["featured", "newest", "price_asc", "price_desc"] as const;
export type CatalogSort = (typeof SORT_OPTIONS)[number];

export const AVAILABILITY_OPTIONS = ["in-stock", "low-stock", "out-of-stock"] as const;
export type AvailabilityFilter = (typeof AVAILABILITY_OPTIONS)[number];

export const PAGE_SIZE = 12;
const MAX_PAGE = 1000;

export interface CatalogFilters {
  q?: string;
  size?: string;
  compression?: string;
  availability?: AvailabilityFilter;
  sort: CatalogSort;
  page: number;
  pageSize: number;
}

const filtersSchema = z.object({
  q: z.string().trim().max(120).optional(),
  size: z.string().trim().max(20).optional(),
  compression: z.string().trim().max(30).optional(),
  availability: z.enum(AVAILABILITY_OPTIONS).optional(),
  sort: z.enum(SORT_OPTIONS).default("featured"),
  page: z.coerce.number().int().min(1).default(1),
});

type RawParams = Record<string, string | string[] | undefined>;

function firstValue(params: RawParams, key: string): string | undefined {
  const value = params[key];
  const raw = Array.isArray(value) ? value[0] : value;
  return raw?.trim() ? raw : undefined;
}

/** Parse + validate shop search params into normalized filters. */
export function parseCatalogFilters(params: RawParams): CatalogFilters {
  const parsed = filtersSchema.safeParse({
    q: firstValue(params, "q"),
    size: firstValue(params, "size"),
    compression: firstValue(params, "compression"),
    availability: firstValue(params, "availability"),
    sort: firstValue(params, "sort"),
    page: firstValue(params, "page"),
  });

  if (!parsed.success) {
    // Fall back field-by-field so one bad param never breaks the shop.
    return {
      q: firstValue(params, "q"),
      size: firstValue(params, "size")?.toUpperCase(),
      compression: firstValue(params, "compression")?.toUpperCase(),
      availability: undefined,
      sort: "featured",
      page: clampPage(Number(firstValue(params, "page") ?? 1)),
      pageSize: PAGE_SIZE,
    };
  }

  return {
    q: parsed.data.q || undefined,
    size: parsed.data.size?.toUpperCase() || undefined,
    compression: parsed.data.compression?.toUpperCase() || undefined,
    availability: parsed.data.availability,
    sort: parsed.data.sort,
    page: clampPage(parsed.data.page),
    pageSize: PAGE_SIZE,
  };
}

function clampPage(page: number): number {
  if (!Number.isFinite(page) || page < 1) return 1;
  return Math.min(Math.floor(page), MAX_PAGE);
}

/** Serialize filters for links/navigation, omitting defaults. */
export function buildCatalogSearchParams(filters: Partial<CatalogFilters>): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.q?.trim()) params.set("q", filters.q.trim());
  if (filters.size) params.set("size", filters.size);
  if (filters.compression) params.set("compression", filters.compression);
  if (filters.availability) params.set("availability", filters.availability);
  if (filters.sort && filters.sort !== "featured") params.set("sort", filters.sort);
  if (filters.page && filters.page > 1) params.set("page", String(filters.page));
  return params;
}

/** True when any non-default filter is active (drives "Clear all"). */
export function hasActiveFilters(filters: CatalogFilters): boolean {
  return Boolean(
    filters.q || filters.size || filters.compression || filters.availability || filters.sort !== "featured",
  );
}

/** Preferred display order for known sizes; unknown sizes follow alphabetically. */
const SIZE_ORDER = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "2XL", "3XL", "4XL"];

export function sortSizes(sizes: string[]): string[] {
  const rank = (size: string) => {
    const index = SIZE_ORDER.indexOf(size.toUpperCase());
    return index === -1 ? SIZE_ORDER.length : index;
  };
  return [...sizes].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
}
