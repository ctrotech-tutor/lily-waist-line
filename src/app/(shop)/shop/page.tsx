import type { Metadata } from "next";
import Link from "next/link";
import { SearchX } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Pagination } from "@/features/catalog/components/pagination";
import { ProductGrid } from "@/features/catalog/components/product-grid";
import { ShopFilters } from "@/features/catalog/components/shop-filters";
import { parseCatalogFilters } from "@/features/catalog/filters";
import {
  getCatalogFacets,
  getCatalogProducts,
  getWishlistProductIds,
} from "@/features/catalog/queries";
import { getCurrentUser } from "@/lib/auth";
import { ROUTES } from "@/lib/config/routes";

export const metadata: Metadata = {
  title: "Shop",
  description: "Shop waist trainers in Light, Medium, and High compression, sizes S to XL.",
};

interface ShopPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function ShopPage({ searchParams }: ShopPageProps) {
  const filters = parseCatalogFilters(await searchParams);

  let result: Awaited<ReturnType<typeof getCatalogProducts>> | null = null;
  let facets = { sizes: [], compressions: [], colors: [] } as Awaited<
    ReturnType<typeof getCatalogFacets>
  >;
  let wishlistIds: string[] = [];

  try {
    const [catalogResult, catalogFacets] = await Promise.all([
      getCatalogProducts(filters),
      getCatalogFacets(),
    ]);
    result = catalogResult;
    facets = catalogFacets;
  } catch (error) {
    console.error("[shop] catalog query failed:", error);
  }

  const user = await getCurrentUser().catch(() => null);
  if (user) {
    wishlistIds = await getWishlistProductIds(user.id).catch(() => []);
  }

  const products = result?.products ?? [];
  const total = result?.total ?? 0;

  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <p className="flex items-center gap-3 text-xs font-bold uppercase tracking-[0.24em] text-rose-700">
          <span aria-hidden className="h-px w-10 bg-gold" /> The collection
        </p>
        <h1 className="font-serif text-4xl font-medium tracking-tight text-neutral-950 sm:text-5xl">
          Shop waist <em className="italic text-rose-700">trainers</em>
        </h1>
        <p className="max-w-2xl leading-relaxed text-neutral-500">
          Waist trainers with Light, Medium, or High compression. Filter by size, compression, or availability.{" "}
          {total > 0 && (
            <span className="text-neutral-700">
              Showing {products.length} of {total} products.
            </span>
          )}
        </p>
      </div>

      <ShopFilters filters={filters} facets={facets} />

      {products.length > 0 ? (
        <>
          <ProductGrid products={products} wishlistIds={wishlistIds} />
          {result && <Pagination filters={filters} totalPages={result.totalPages} />}
        </>
      ) : (
        <div className="flex flex-col items-center gap-4 rounded-[2rem] border border-dashed border-rose-300 bg-white px-6 py-16 text-center shadow-card">
          <span className="flex size-14 items-center justify-center rounded-full bg-rose-100 text-rose-800">
            <SearchX className="size-7" aria-hidden />
          </span>
          <div className="space-y-1.5">
            <h2 className="font-serif text-3xl font-medium text-neutral-950">No products found</h2>
            <p className="mx-auto max-w-sm text-sm text-neutral-500">
              {total === 0 && !filters.q && !filters.size && !filters.compression && !filters.availability
                ? "The catalog is being prepared. Please check back soon."
                : "Try a different search term or clear your filters to see more products."}
            </p>
          </div>
          <Link href={ROUTES.SHOP} className={buttonVariants({ variant: "outline" })}>
            Clear filters
          </Link>
        </div>
      )}
    </div>
  );
}
