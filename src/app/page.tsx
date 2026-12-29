import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen, Camera, RotateCcw, ShieldCheck, Sparkles, Truck } from "lucide-react";

import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Reveal } from "@/components/ui/reveal";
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
import { cn } from "@/lib/utils";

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

const COLLECTION_IMAGES: Record<string, string> = {
  postpartum: "/images/brand/product-postpartum.jpg",
  everyday: "/images/brand/product-everyday.jpg",
  sculpt: "/images/brand/product-sculpt.jpg",
};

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
    <div className="min-h-screen bg-porcelain">
      <SiteHeader />

      <main id="main-content">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-40 -top-40 size-[34rem] rounded-full bg-blush/70 blur-3xl"
          />
          <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 pb-20 pt-14 lg:grid-cols-2 lg:pb-24 lg:pt-20">
            <div className="animate-fade-up space-y-7">
              <p className="flex items-center gap-3 text-xs font-bold uppercase tracking-[0.24em] text-rose-700">
                <span aria-hidden className="h-px w-10 bg-gold" />
                Waist trainers & sculptwear
              </p>
              <h1 className="font-serif text-5xl font-medium leading-[1.05] tracking-tight text-neutral-950 sm:text-6xl lg:text-7xl">
                Shape, support, and all-day{" "}
                <em className="font-medium italic text-rose-700">comfort.</em>
              </h1>
              <p className="max-w-lg text-lg leading-relaxed text-neutral-600">
                Waist trainers with real support, breathable fabric, and a fit that
                moves when you do. No rolling, no digging, and no constant adjusting.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link href={ROUTES.SHOP} className={buttonVariants({ size: "lg" })}>
                  Shop waist trainers <ArrowRight aria-hidden />
                </Link>
                <Link href={ROUTES.FIT_FINDER} className={buttonVariants({ variant: "outline", size: "lg" })}>
                  <Sparkles aria-hidden /> Find your fit
                </Link>
              </div>
              <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-neutral-600">
                <li className="flex items-center gap-2">
                  <Truck className="size-4 text-rose-700" aria-hidden /> Flat $10 tracked shipping
                </li>
                <li className="flex items-center gap-2">
                  <RotateCcw className="size-4 text-rose-700" aria-hidden /> 30-day returns
                </li>
                <li className="flex items-center gap-2">
                  <ShieldCheck className="size-4 text-rose-700" aria-hidden /> Sizes S to XL
                </li>
              </ul>
            </div>

            <div className="animate-fade-up relative [animation-delay:120ms]">
              <div className="relative aspect-[4/5] overflow-hidden rounded-[2.5rem] shadow-lift">
                <Image
                  src="/images/brand/hero.jpg"
                  alt="Woman wearing a black sculpting waist trainer against a soft blush studio backdrop"
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>
              <Link
                href={ROUTES.SHOP}
                className="group absolute -bottom-5 left-5 flex items-center gap-3 rounded-2xl border border-neutral-200/80 bg-white/90 px-4 py-3 shadow-soft backdrop-blur transition-all hover:-translate-y-0.5 hover:shadow-lift sm:left-8"
              >
                <span className="flex size-10 items-center justify-center rounded-full bg-rose-100 text-rose-800">
                  <Sparkles className="size-5" aria-hidden />
                </span>
                <span>
                  <span className="block text-sm font-bold text-neutral-950">Complete the set</span>
                  <span className="block text-xs text-neutral-500">Save 10% on all three trainers</span>
                </span>
                <ArrowRight className="size-4 text-rose-700 transition-transform group-hover:translate-x-0.5" aria-hidden />
              </Link>
            </div>
          </div>
        </section>

        {/* Featured products */}
        <section className="border-y border-neutral-200/70 bg-cream/70">
          <div className="mx-auto max-w-7xl space-y-10 px-5 py-20">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="space-y-2">
                <p className="flex items-center gap-3 text-xs font-bold uppercase tracking-[0.24em] text-rose-700">
                  <span aria-hidden className="h-px w-10 bg-gold" /> Customer favorites
                </p>
                <h2 className="font-serif text-4xl font-medium tracking-tight text-neutral-950 sm:text-5xl">
                  Featured <em className="italic text-rose-700">trainers</em>
                </h2>
                <p className="text-base text-neutral-500">
                  What customers keep coming back for.
                </p>
              </div>
              <Link
                href={ROUTES.SHOP}
                className="group inline-flex items-center gap-1.5 text-sm font-bold text-rose-800 underline-offset-4 hover:underline"
              >
                Shop all products
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
              </Link>
            </div>

            {featured.length > 0 ? (
              <ProductGrid products={featured} wishlistIds={wishlistIds} />
            ) : (
              <EmptyState
                icon={Sparkles}
                title="New styles are on the way"
                titleLevel={3}
                description="We are stocking new styles now. Check the shop page for what is available today."
              />
            )}
          </div>
        </section>

        <Reveal>
          <BundleShowcase bundles={bundles} />
        </Reveal>

        {/* Shop by goal */}
        <section className="mx-auto max-w-7xl px-5 py-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-2">
              <p className="flex items-center gap-3 text-xs font-bold uppercase tracking-[0.24em] text-rose-700">
                <span aria-hidden className="h-px w-10 bg-gold" /> Start with your goal
              </p>
              <h2 className="font-serif text-4xl font-medium tracking-tight text-neutral-950 sm:text-5xl">
                Shop by <em className="italic text-rose-700">goal</em>
              </h2>
              <p className="text-base text-neutral-500">
                Every trainer here was picked for a purpose.
              </p>
            </div>
            <Link
              href={ROUTES.COLLECTIONS}
              className="group inline-flex items-center gap-1.5 text-sm font-bold text-rose-800 underline-offset-4 hover:underline"
            >
              All collections
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
            </Link>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-3">
            {GOAL_COLLECTIONS.map((collection, index) => {
              const count = filterByCollection(allProducts, collection).length;
              const image = COLLECTION_IMAGES[collection.slug] ?? "/images/brand/product-sculpt.jpg";
              return (
                <Reveal key={collection.slug} className="h-full" delay={index * 70}>
                <Link
                  href={ROUTE_BUILDERS.collection(collection.slug)}
                  className="group flex h-full flex-col overflow-hidden rounded-[2rem] border border-neutral-200/80 bg-white shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-lift"
                >
                  <span className="relative block aspect-[16/10] overflow-hidden bg-blush">
                    <Image
                      src={image}
                      alt=""
                      fill
                      sizes="(max-width: 640px) 100vw, 33vw"
                      className="object-cover object-top transition-transform duration-500 group-hover:scale-105"
                    />
                  </span>
                  <span className="block flex-1 p-6">
                    <span className="font-serif text-3xl font-medium text-neutral-950">
                      {collection.name}
                    </span>
                    <span className="mt-1 block text-sm font-bold text-rose-700">
                      {collection.tagline}
                    </span>
                    <span className="mt-3 line-clamp-3 block text-sm leading-relaxed text-neutral-600">
                      {collection.description}
                    </span>
                    <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-neutral-950">
                      {count > 0
                        ? `Shop ${count} ${count === 1 ? "trainer" : "trainers"}`
                        : "Explore"}
                      <ArrowRight className="size-4 text-rose-700 transition-transform group-hover:translate-x-0.5" aria-hidden />
                    </span>
                  </span>
                </Link>
                </Reveal>
              );
            })}
          </div>

          {/* Fit finder band */}
          <Reveal>
          <div className="brand-sheen mt-14 grid overflow-hidden rounded-[2.5rem] bg-neutral-950 text-white shadow-lift lg:grid-cols-2">
            <div className="relative min-h-64">
              <Image
                src="/images/brand/lifestyle-fit.jpg"
                alt="Woman checking her fit in a bright mirror vanity"
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            </div>
            <div className="flex flex-col justify-center gap-5 p-8 sm:p-12">
              <p className="flex items-center gap-3 text-xs font-bold uppercase tracking-[0.24em] text-rose-200">
                <Sparkles className="size-4 text-gold-soft" aria-hidden /> The fit finder
              </p>
              <h3 className="font-serif text-4xl font-medium leading-tight sm:text-5xl">
                Not sure where to <em className="italic text-rose-300">start?</em>
              </h3>
              <p className="max-w-md leading-relaxed text-neutral-300">
                Answer three quick questions and we will match you with a trainer,
                compression level, and size. About 30 seconds, with the reasoning in
                plain English.
              </p>
              <div>
                <Link
                  href={ROUTES.FIT_FINDER}
                  className={cn(buttonVariants({ size: "lg" }), "bg-rose-600 hover:bg-rose-700")}
                >
                  Take the fit quiz <ArrowRight aria-hidden />
                </Link>
              </div>
            </div>
          </div>
          </Reveal>
        </section>

        {/* Perks */}
        <section className="mx-auto grid max-w-7xl gap-10 px-5 pb-20 sm:grid-cols-3">
          {PERKS.map((perk, index) => (
            <Reveal key={perk.title} delay={index * 80}>
            <div className="flex flex-col items-center gap-3 text-center">
              <span className="flex size-14 items-center justify-center rounded-full bg-rose-100 text-rose-800 shadow-card">
                <perk.icon className="size-6" aria-hidden />
              </span>
              <h3 className="font-serif text-2xl font-medium text-neutral-950">{perk.title}</h3>
              <p className="max-w-xs text-sm leading-relaxed text-neutral-500">{perk.text}</p>
            </div>
            </Reveal>
          ))}
        </section>

        {(latestPost || customerPhotos.length > 0) && (
          <section className="border-t border-neutral-200/70 bg-cream/70">
            <div className="mx-auto grid max-w-7xl gap-12 px-5 py-20 lg:grid-cols-2">
              {latestPost && (
                <Reveal>
                <div>
                  <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.24em] text-rose-700">
                    <BookOpen className="size-4" aria-hidden /> From the journal
                  </p>
                  <h2 className="mt-4 font-serif text-4xl font-medium leading-tight tracking-tight text-neutral-950">
                    {latestPost.title}
                  </h2>
                  <p className="mt-4 max-w-xl leading-relaxed text-neutral-600">
                    {latestPost.excerpt}
                  </p>
                  <div className="mt-6 flex flex-wrap items-center gap-4">
                    <Link href={ROUTE_BUILDERS.journalPost(latestPost.slug)} className={buttonVariants({ variant: "outline" })}>
                      Read the guide <ArrowRight aria-hidden />
                    </Link>
                    <Link href={ROUTES.JOURNAL} className="inline-flex items-center gap-1.5 text-sm font-bold text-rose-800 underline-offset-4 hover:underline">
                      All journal notes <ArrowRight className="size-4" aria-hidden />
                    </Link>
                  </div>
                </div>
                </Reveal>
              )}

              {customerPhotos.length > 0 && (
                <Reveal delay={90}>
                <div>
                  <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.24em] text-rose-700">
                    <Camera className="size-4" aria-hidden /> Worn by customers
                  </p>
                  <h2 className="mt-4 font-serif text-4xl font-medium tracking-tight text-neutral-950">
                    Real fits, shared by <em className="italic text-rose-700">buyers</em>
                  </h2>
                  <div className="mt-6 grid grid-cols-4 gap-3">
                    {customerPhotos.slice(0, 4).map((photo) => (
                      <Link
                        key={photo.id}
                        href={ROUTE_BUILDERS.product(photo.productId, photo.productSlug)}
                        className="group relative aspect-[4/5] overflow-hidden rounded-3xl bg-blush shadow-card"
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
                  <Link href={ROUTES.GALLERY} className="group mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-rose-800 underline-offset-4 hover:underline">
                    See the customer wall
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </Link>
                </div>
                </Reveal>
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
