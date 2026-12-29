import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SearchX, Sparkles } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { filterByCollection, getGoalCollection } from "@/features/catalog/collections";
import { ProductGrid } from "@/features/catalog/components/product-grid";
import { getCatalogProducts, getWishlistProductIds } from "@/features/catalog/queries";
import { getCurrentUser } from "@/lib/auth";
import { ROUTES } from "@/lib/config/routes";

export const dynamic = "force-dynamic";

interface CollectionPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: CollectionPageProps): Promise<Metadata> {
  const { slug } = await params;
  const collection = getGoalCollection(slug);
  if (!collection) return { title: "Collection not found" };
  return {
    title: `${collection.name} waist trainers`,
    description: collection.description,
  };
}

/** One shop-by-goal collection: curated trainers for a single goal. */
export default async function CollectionPage({ params }: CollectionPageProps) {
  const { slug } = await params;
  const collection = getGoalCollection(slug);
  if (!collection) notFound();

  const result = await getCatalogProducts({
    sort: "featured",
    page: 1,
    pageSize: 48,
  }).catch(() => null);
  const products = filterByCollection(result?.products ?? [], collection);

  const user = await getCurrentUser().catch(() => null);
  const wishlistIds = user
    ? await getWishlistProductIds(user.id).catch(() => [])
    : [];

  return (
    <div className="space-y-10">
      <div className="brand-sheen grid overflow-hidden rounded-[2rem] border border-neutral-200/80 bg-white shadow-card lg:grid-cols-2">
        <div className="space-y-3 p-7 sm:p-10">
          <p className="flex items-center gap-3 text-xs font-bold uppercase tracking-[0.24em] text-rose-700">
            <span aria-hidden className="h-px w-10 bg-gold" /> Shop by goal
          </p>
          <h1 className="font-serif text-4xl font-medium tracking-tight text-neutral-950 sm:text-5xl">
            {collection.name}
          </h1>
          <p className="text-sm font-bold text-rose-700">{collection.tagline}</p>
          <p className="max-w-xl leading-relaxed text-neutral-600">
            {collection.description}
          </p>
          {products.length > 0 && (
            <p className="inline-flex rounded-full bg-rose-100 px-3 py-1 text-xs font-bold text-rose-900">
              {products.length} {products.length === 1 ? "trainer" : "trainers"}
            </p>
          )}
        </div>
        <div className="relative min-h-60 bg-blush">
          <Image
            src={
              collection.slug === "postpartum"
                ? "/images/brand/product-postpartum.jpg"
                : collection.slug === "everyday"
                  ? "/images/brand/product-everyday.jpg"
                  : "/images/brand/product-sculpt.jpg"
            }
            alt=""
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover object-top"
          />
        </div>
      </div>

      {products.length > 0 ? (
        <ProductGrid products={products} wishlistIds={wishlistIds} />
      ) : (
        <div className="flex flex-col items-center gap-4 rounded-[2rem] border border-dashed border-rose-300 bg-white px-6 py-16 text-center shadow-card">
          <span className="flex size-14 items-center justify-center rounded-full bg-rose-100 text-rose-800">
            <SearchX className="size-7" aria-hidden />
          </span>
          <div className="space-y-1.5">
            <h2 className="font-serif text-3xl font-medium text-neutral-950">
              New trainers are on the way
            </h2>
            <p className="mx-auto max-w-sm text-sm text-neutral-500">
              This goal does not have trainers listed right now. Browse the full shop, or let
              the fit finder point you somewhere close.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href={ROUTES.SHOP} className={buttonVariants({ variant: "outline" })}>
              Browse all trainers
            </Link>
            <Link href={ROUTES.FIT_FINDER} className={buttonVariants()}>
              <Sparkles className="size-4" aria-hidden /> Find my fit
            </Link>
          </div>
        </div>
      )}

      <p className="text-sm text-neutral-500">
        <Link
          href={ROUTES.COLLECTIONS}
          className="font-medium text-rose-700 underline-offset-4 hover:underline"
        >
          See all goals
        </Link>
        <span aria-hidden className="mx-2 text-neutral-300">·</span>
        New here? Our{" "}
        <Link href={ROUTES.SIZE_GUIDE} className="font-medium text-rose-700 underline-offset-4 hover:underline">
          size guide
        </Link>{" "}
        explains measuring and compression in two minutes.
      </p>
    </div>
  );
}
