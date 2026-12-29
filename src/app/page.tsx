import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen, Camera, RotateCcw, ShieldCheck, Sparkles, Truck } from "lucide-react";

import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { buttonVariants } from "@/components/ui/button";
import { filterByCollection, GOAL_COLLECTIONS } from "@/features/catalog/collections";
import { ProductGrid } from "@/features/catalog/components/product-grid";
import { RecentlyViewedRail } from "@/features/catalog/components/recently-viewed-rail";
import {
  getCatalogProducts,
  getFeaturedProducts,
  getWishlistProductIds,
} from "@/features/catalog/queries";
import { BundleShowcase } from "@/features/bundles/components/bundle-showcase";
import { getActiveBundles } from "@/features/bundles/queries";
import { getPublishedPosts } from "@/features/journal/queries";
import { getPublishedPhotos } from "@/features/photos/queries";
import { getCurrentUser } from "@/lib/auth";
import { ROUTE_BUILDERS, ROUTES } from "@/lib/config/routes";

const PERKS = [
  {
    icon: Truck,
    title: "Fast, tracked shipping",
    text: "Every order ships with tracking and delivery updates by email.",
  },
  {
    icon: RotateCcw,
    title: "30-day easy returns",
    text: "Ordered the wrong size? You have 30 days to exchange or return it.",
  },
  {
    icon: ShieldCheck,
    title: "Secure checkout",
    text: "We never see or store your card details. Payments happen on Cash App or PayPal's own secure systems.",
  },
] as const;

export default async function HomePage() {
  let featured: Awaited<ReturnType<typeof getFeaturedProducts>> = [];
  try {
    featured = await getFeaturedProducts(4);
  } catch (error) {
    console.error("[home] featured products query failed:", error);
  }

  const catalog = await getCatalogProducts({
    sort: "featured",
    page: 1,
    pageSize: 48,
  }).catch(() => null);
  const allProducts = catalog?.products ?? [];

  const bundles = await getActiveBundles().catch(() => []);
  const latestPost = await getPublishedPosts(1)
    .then((posts) => posts[0] ?? null)
    .catch(() => null);
  const customerPhotos = await getPublishedPhotos(undefined, 8).catch(() => []);

  const user = await getCurrentUser().catch(() => null);
  const wishlistIds = user
    ? await getWishlistProductIds(user.id).catch(() => [])
    : [];

  return (
    <div className="min-h-screen bg-white">
      <SiteHeader />

      <main id="main-content">
        {/* Hero */}
        <section className="mx-auto grid max-w-7xl items-center gap-10 px-5 pb-16 pt-12 lg:grid-cols-2 lg:pt-20">
          <div className="space-y-6">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rose-700">
              Waist trainers & sculptwear
            </p>
            <h1 className="font-serif text-4xl leading-tight tracking-tight text-neutral-950 sm:text-5xl">
              Shape, support, and all-day comfort.
            </h1>
            <p className="max-w-lg text-base leading-relaxed text-neutral-600">
              Waist trainers with real support, breathable fabric, and a fit that moves when you do.
              No rolling, no digging, and no constant adjusting.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href={ROUTES.SHOP} className={buttonVariants({ size: "lg" })}>
                Shop waist trainers
              </Link>
              <Link href={ROUTES.ABOUT} className={buttonVariants({ variant: "outline", size: "lg" })}>
                Our story
              </Link>
            </div>
          </div>
          <div className="relative aspect-[4/5] overflow-hidden rounded-3xl bg-neutral-100 sm:aspect-[5/4] lg:aspect-[4/5]">
            <Image
              src="/auth-1.png"
              alt="Lily Waist Line editorial campaign"
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
        </section>

        {/* Featured products */}
        <section className="border-t border-neutral-100 bg-neutral-50">
          <div className="mx-auto max-w-7xl space-y-8 px-5 py-16">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="space-y-1.5">
                <h2 className="font-serif text-3xl tracking-tight text-neutral-950">
                  Featured trainers
                </h2>
                <p className="text-sm text-neutral-500">
                  What customers keep coming back for.
                </p>
              </div>
              <Link
                href={ROUTES.SHOP}
                className="text-sm font-medium text-rose-700 underline-offset-4 hover:underline"
              >
                Shop all products
              </Link>
            </div>

            {featured.length > 0 ? (
              <ProductGrid products={featured} wishlistIds={wishlistIds} />
            ) : (
              <div className="rounded-2xl border border-dashed border-neutral-300 bg-white px-6 py-12 text-center">
                <p className="font-medium text-neutral-900">New styles are on the way</p>
                <p className="mx-auto mt-1 max-w-sm text-sm text-neutral-500">
                  We&apos;re stocking new styles now. Check the shop page for what&apos;s available today.
                </p>
              </div>
            )}
          </div>
        </section>

        <BundleShowcase bundles={bundles} />

        {/* Shop by goal */}
        <section className="mx-auto max-w-7xl px-5 py-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1.5">
              <h2 className="font-serif text-3xl tracking-tight text-neutral-950">Shop by goal</h2>
              <p className="text-sm text-neutral-500">
                Start with what your body needs. Every trainer here was picked for a purpose.
              </p>
            </div>
            <Link
              href={ROUTES.COLLECTIONS}
              className="text-sm font-medium text-rose-700 underline-offset-4 hover:underline"
            >
              All collections
            </Link>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-3">
            {GOAL_COLLECTIONS.map((collection) => {
              const count = filterByCollection(allProducts, collection).length;
              return (
                <Link
                  key={collection.slug}
                  href={ROUTE_BUILDERS.collection(collection.slug)}
                  className="group rounded-2xl border border-neutral-200 bg-white p-6 transition-shadow hover:shadow-lg"
                >
                  <h3 className="font-serif text-2xl text-neutral-950">{collection.name}</h3>
                  <p className="mt-1 text-sm font-medium text-rose-700">{collection.tagline}</p>
                  <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-neutral-600">
                    {collection.description}
                  </p>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-neutral-950">
                    {count > 0
                      ? `Shop ${count} ${count === 1 ? "trainer" : "trainers"}`
                      : "Explore"}
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </span>
                </Link>
              );
            })}
          </div>

          <Link
            href={ROUTES.FIT_FINDER}
            className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-neutral-950 px-6 py-5 text-white transition-colors hover:bg-neutral-900"
          >
            <span className="flex items-center gap-3">
              <Sparkles className="size-6 shrink-0 text-rose-300" aria-hidden />
              <span>
                <span className="block font-serif text-lg">Not sure where to start?</span>
                <span className="block text-sm text-white/70">
                  The 30-second fit finder matches you with a trainer, compression, and size.
                </span>
              </span>
            </span>
            <ArrowRight className="size-5 shrink-0" aria-hidden />
          </Link>
        </section>

        {/* Perks */}
        <section className="mx-auto grid max-w-7xl gap-8 px-5 py-16 sm:grid-cols-3">
          {PERKS.map((perk) => (
            <div key={perk.title} className="flex flex-col items-center gap-3 text-center">
              <span className="flex size-12 items-center justify-center rounded-full bg-rose-50 text-rose-700">
                <perk.icon className="size-6" aria-hidden />
              </span>
              <h3 className="font-medium text-neutral-950">{perk.title}</h3>
              <p className="max-w-xs text-sm leading-relaxed text-neutral-500">{perk.text}</p>
            </div>
          ))}
        </section>

        {(latestPost || customerPhotos.length > 0) && (
          <section className="border-t border-neutral-100 bg-neutral-50">
            <div className="mx-auto grid max-w-7xl gap-10 px-5 py-16 lg:grid-cols-2">
              {latestPost && (
                <div>
                  <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-rose-700">
                    <BookOpen className="size-4" aria-hidden /> From the journal
                  </p>
                  <h2 className="mt-3 font-serif text-3xl tracking-tight text-neutral-950">
                    {latestPost.title}
                  </h2>
                  <p className="mt-3 max-w-xl text-sm leading-relaxed text-neutral-600">
                    {latestPost.excerpt}
                  </p>
                  <div className="mt-5 flex flex-wrap gap-3">
                    <Link
                      href={ROUTE_BUILDERS.journalPost(latestPost.slug)}
                      className={buttonVariants({ variant: "outline" })}
                    >
                      Read the guide <ArrowRight aria-hidden />
                    </Link>
                    <Link href={ROUTES.JOURNAL} className="inline-flex items-center text-sm font-medium text-rose-700 underline-offset-4 hover:underline">
                      All journal notes
                    </Link>
                  </div>
                </div>
              )}

              {customerPhotos.length > 0 && (
                <div>
                  <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-rose-700">
                    <Camera className="size-4" aria-hidden /> Worn by customers
                  </p>
                  <h2 className="mt-3 font-serif text-3xl tracking-tight text-neutral-950">
                    Real fits, shared by buyers
                  </h2>
                  <div className="mt-5 grid grid-cols-4 gap-3">
                    {customerPhotos.slice(0, 4).map((photo) => (
                      <Link
                        key={photo.id}
                        href={ROUTE_BUILDERS.product(photo.productId, photo.productSlug)}
                        className="group relative aspect-[4/5] overflow-hidden rounded-2xl bg-neutral-100"
                        aria-label={`Photo by ${photo.authorName} wearing ${photo.productName}`}
                      >
                        <Image
                          src={photo.imageUrl}
                          alt=""
                          fill
                          sizes="(max-width: 768px) 25vw, 160px"
                          className="object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      </Link>
                    ))}
                  </div>
                  <Link href={ROUTES.GALLERY} className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-rose-700 underline-offset-4 hover:underline">
                    See the customer wall <ArrowRight className="size-4" aria-hidden />
                  </Link>
                </div>
              )}
            </div>
          </section>
        )}

        <RecentlyViewedRail />
      </main>

      <SiteFooter />
    </div>
  );
}
