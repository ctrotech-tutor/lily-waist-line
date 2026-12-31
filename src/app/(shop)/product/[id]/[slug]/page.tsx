import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ChevronRight } from "lucide-react";

import { ProductGallery } from "@/features/catalog/components/product-gallery";
import { FitPanel, ProductTrustRow } from "@/features/catalog/components/fit-panel";
import { ProductGrid } from "@/features/catalog/components/product-grid";
import { RecentlyViewedRail } from "@/features/catalog/components/recently-viewed-rail";
import { RecordRecentlyViewed } from "@/features/catalog/components/record-recently-viewed";
import { formatPrice } from "@/features/catalog/pricing";
import { VariantSelector } from "@/features/catalog/components/variant-selector";
import {
  getCatalogProducts,
  getProductById,
  getWishlistProductIds,
} from "@/features/catalog/queries";
import { BundlePanel } from "@/features/bundles/components/bundle-panel";
import { getBundlesForProduct } from "@/features/bundles/queries";
import { CustomerPhotosStrip } from "@/features/photos/components/customer-photos-strip";
import { StarRating } from "@/features/reviews/components/star-rating";
import { ReviewsSection } from "@/features/reviews/components/reviews-section";
import { getProductReviews, getReviewEligibility } from "@/features/reviews/queries";
import { NO_ELIGIBILITY } from "@/features/reviews/types";
import { getCurrentUser } from "@/lib/auth";
import { ROUTE_BUILDERS, ROUTES } from "@/lib/config/routes";

interface ProductPageProps {
  params: Promise<{ id: string; slug: string }>;
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { id } = await params;
  const product = await getProductById(id).catch(() => null);
  if (!product) return { title: "Product" };
  return {
    title: `${product.name}`,
    description: product.shortDescription || product.description.slice(0, 160),
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { id, slug } = await params;

  const product = await getProductById(id).catch((error) => {
    console.error("[product] query failed:", error);
    return null;
  });
  if (!product) notFound();

  // Canonical slug redirect (legacy SEO behavior).
  if (slug !== product.slug) {
    redirect(ROUTE_BUILDERS.product(product.id, product.slug));
  }

  const user = await getCurrentUser().catch(() => null);
  const wishlistIds = user
    ? await getWishlistProductIds(user.id).catch(() => [])
    : [];
  const isWishlisted = wishlistIds.includes(product.id);

  const { reviews, summary } = await getProductReviews(product.id);
  const eligibility = user
    ? await getReviewEligibility(user.id, product.id)
    : NO_ELIGIBILITY;

  const bundlesForProduct = (await getBundlesForProduct(product.id).catch(() => []))
    .map((bundle) => ({
      ...bundle,
      products: bundle.products.filter((partner) => partner.id !== product.id),
    }))
    .filter((bundle) => bundle.products.length > 0);

  let related: Awaited<ReturnType<typeof getCatalogProducts>>["products"] = [];
  try {
    const result = await getCatalogProducts({ sort: "featured", page: 1, pageSize: 5 });
    related = result.products.filter((p) => p.id !== product.id).slice(0, 4);
  } catch (error) {
    console.error("[product] related query failed:", error);
  }

  const sizes = [...new Set(product.variants.map((v) => v.size))];
  const compressions = [...new Set(product.variants.map((v) => v.compressionLevel))];
  const colors = [...new Set(product.variants.map((v) => v.color).filter(Boolean))];

  return (
    <div className="space-y-14">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-[13px] font-medium text-neutral-500">
        <Link href={ROUTES.HOME} className="hover:text-rose-300">Home</Link>
        <ChevronRight className="size-3.5" aria-hidden />
        <Link href={ROUTES.SHOP} className="hover:text-rose-300">Shop</Link>
        <ChevronRight className="size-3.5" aria-hidden />
        <span aria-current="page" className="font-semibold text-rose-300">{product.name}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2 lg:gap-14">
        <ProductGallery images={product.images} productName={product.name} />

        <div className="space-y-6">
          <div className="space-y-2">
            <h1 className="font-serif text-4xl font-medium leading-[1.08] tracking-tight text-neutral-950 sm:text-5xl">
              {product.name}
            </h1>
            {product.shortDescription && (
              <p className="leading-relaxed text-neutral-600">{product.shortDescription}</p>
            )}
            {summary.count > 0 && (
              <a
                href="#reviews"
                className="inline-flex items-center gap-2 text-sm text-neutral-600 hover:text-rose-300"
              >
                <StarRating value={summary.average} />
                <span className="font-semibold text-neutral-950">
                  {summary.average?.toFixed(1)}
                </span>
                <span className="underline-offset-4 hover:underline">
                  {summary.count} {summary.count === 1 ? "review" : "reviews"}
                </span>
              </a>
            )}
          </div>

          <VariantSelector product={product} isWishlisted={isWishlisted} />
          <RecordRecentlyViewed
            entry={{
              id: product.id,
              name: product.name,
              slug: product.slug,
              imageUrl: product.defaultImageUrl,
              priceLabel: formatPrice(product.minPrice, product.currency),
            }}
          />

          <FitPanel />
          <ProductTrustRow />
        </div>
      </div>

      <BundlePanel bundles={bundlesForProduct} />

      {(product.description || sizes.length > 0) && (
        <section className="brand-sheen grid gap-10 rounded-[2rem] border border-neutral-200/80 bg-neutral-100 p-7 shadow-card sm:p-10 lg:grid-cols-[2fr_1fr]">
          <div className="space-y-3">
            <h2 className="font-serif text-3xl font-medium text-neutral-950">About this <em className="italic text-rose-400">trainer</em></h2>
            <p className="whitespace-pre-line leading-relaxed text-neutral-600">
              {product.description}
            </p>
          </div>
          <div className="space-y-4 text-sm">
            {sizes.length > 0 && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-rose-400">Sizes</h3>
                <p className="mt-1 text-neutral-600">{sizes.join(", ")}</p>
              </div>
            )}
            {compressions.length > 0 && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-rose-400">Compression levels</h3>
                <p className="mt-1 text-neutral-600">{compressions.join(", ")}</p>
              </div>
            )}
            {colors.length > 0 && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-rose-400">Colors</h3>
                <p className="mt-1 text-neutral-600">{colors.join(", ")}</p>
              </div>
            )}
          </div>
        </section>
      )}

      <CustomerPhotosStrip productId={product.id} />

      <ReviewsSection
        productId={product.id}
        productName={product.name}
        productPath={ROUTE_BUILDERS.product(product.id, product.slug)}
        reviews={reviews}
        summary={summary}
        eligibility={eligibility}
        isSignedIn={Boolean(user)}
      />

      {related.length > 0 && (
        <section className="space-y-5">
          <div className="flex items-end justify-between gap-4">
            <h2 className="font-serif text-3xl font-medium tracking-tight text-neutral-950 sm:text-4xl">You may also <em className="italic text-rose-400">like</em></h2>
            <Link
              href={ROUTES.SHOP}
              className="text-sm font-bold text-rose-300 underline-offset-4 hover:underline"
            >
              Shop all
            </Link>
          </div>
          <ProductGrid products={related} wishlistIds={wishlistIds} />
        </section>
      )}

      <RecentlyViewedRail excludeId={product.id} bare />
    </div>
  );
}
