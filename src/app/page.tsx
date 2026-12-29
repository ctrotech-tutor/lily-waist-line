import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen, Camera, RotateCcw, Ruler, Search, ShieldCheck, Sparkles, Star, Truck } from "lucide-react";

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
import { getReviewSummary } from "@/features/reviews/queries";
import { displayStarCount } from "@/features/reviews/rating";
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

function HeroBadge({ circleId, className }: { circleId: string; className?: string }) {
  return (
    <div aria-hidden className={cn("relative size-28 sm:size-32", className)}>
      <div className="absolute inset-0 rounded-full bg-white/95 shadow-soft ring-1 ring-rose-200/70 backdrop-blur" />
      <svg viewBox="0 0 100 100" className="animate-spin-slow relative size-full text-rose-700">
        <defs>
          <path
            id={circleId}
            d="M 50,50 m -36,0 a 36,36 0 1,1 72,0 a 36,36 0 1,1 -72,0"
          />
        </defs>
        <text className="fill-current text-[8px] font-bold uppercase">
          <textPath href={`#${circleId}`} textLength={224} lengthAdjust="spacingAndGlyphs">
            Sculpt • Support • Comfort • Lily Waist Line •
          </textPath>
        </text>
      </svg>
      <span className="absolute inset-0 flex items-center justify-center">
        <Sparkles className="size-6 text-gold" />
      </span>
    </div>
  );
}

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
  const reviewSummary = await getReviewSummary().catch(() => null);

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
            className="pointer-events-none absolute -left-40 top-10 size-[30rem] rounded-full bg-blush/50 blur-3xl"
          />
          <div className="absolute inset-y-0 right-0 hidden w-[57%] lg:block xl:w-[55%]">
            <Image
              src="/images/brand/hero-editorial.jpg"
              alt="Woman wearing a black waist trainer and leggings, seated on warm stone steps"
              fill
              priority
              sizes="(min-width: 1024px) 57vw, 100vw"
              className="object-cover object-[68%_38%]"
            />
            <div
              aria-hidden
              className="absolute inset-y-0 left-0 w-44 bg-gradient-to-r from-porcelain via-porcelain/40 to-transparent xl:w-64"
            />
            <HeroBadge
              circleId="hero-badge-circle-desktop"
              className="absolute left-8 top-16 z-10 xl:left-20 xl:top-24"
            />
          </div>

          <div className="relative z-10 mx-auto max-w-7xl px-5 pb-16 pt-12 sm:pt-16 lg:pb-28 lg:pt-24">
            <div className="grid lg:grid-cols-12">
              <div className="animate-fade-up space-y-7 lg:col-span-6">
                <h1 className="font-sans text-[2.9rem] font-extrabold uppercase leading-[0.98] tracking-tight text-neutral-950 sm:text-6xl xl:text-7xl">
                  Sculpt your waist.
                  <em className="block font-serif font-medium normal-case italic tracking-normal text-rose-600">
                    Feel confident.
                  </em>
                </h1>
                <p className="max-w-lg text-lg leading-relaxed text-neutral-600">
                  Premium waist trainers designed for women who want to look
                  sculpted, feel supported, and move comfortably all day. No
                  rolling, no digging, no constant adjusting.
                </p>

                <form
                  action={ROUTES.SHOP}
                  method="get"
                  role="search"
                  className="flex max-w-lg items-center gap-2 rounded-full border border-neutral-200 bg-white py-1.5 pl-6 shadow-soft transition-shadow focus-within:ring-2 focus-within:ring-rose-500/60"
                >
                  <label htmlFor="hero-search" className="sr-only">
                    Search trainers
                  </label>
                  <input
                    id="hero-search"
                    name="q"
                    type="text"
                    inputMode="search"
                    placeholder="Search trainers, compression, sizes..."
                    className="w-full min-w-0 bg-transparent text-base text-neutral-900 placeholder:text-neutral-400 focus:outline-none"
                  />
                  <button
                    type="submit"
                    aria-label="Search"
                    className="flex size-11 shrink-0 items-center justify-center rounded-full bg-rose-800 text-white transition-colors hover:bg-rose-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
                  >
                    <Search className="size-5" aria-hidden />
                  </button>
                </form>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm text-neutral-500">Popular:</span>
                  {[
                    { label: "Maximum Sculpt", href: "/collections/sculpt" },
                    { label: "Everyday Comfort", href: "/collections/everyday" },
                    { label: "Postpartum", href: "/collections/postpartum" },
                    { label: "Zip-Front", href: "/shop?q=zip-front" },
                  ].map((pill) => (
                    <Link
                      key={pill.href}
                      href={pill.href}
                      className="rounded-full border border-neutral-200 bg-white/80 px-4 py-1.5 text-sm font-medium text-neutral-700 transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-800"
                    >
                      {pill.label}
                    </Link>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <div aria-hidden className="flex -space-x-3">
                    {[
                      { initials: "JM", classes: "bg-rose-100 text-rose-800" },
                      { initials: "AK", classes: "bg-rose-200 text-rose-900" },
                      { initials: "RS", classes: "bg-blush text-rose-800" },
                      { initials: "TP", classes: "bg-gold-soft text-rose-950" },
                      { initials: "DL", classes: "bg-rose-100 text-rose-800" },
                    ].map((avatar) => (
                      <span
                        key={avatar.initials}
                        className={`flex size-10 items-center justify-center rounded-full text-xs font-bold ring-2 ring-porcelain ${avatar.classes}`}
                      >
                        {avatar.initials}
                      </span>
                    ))}
                  </div>
                  <div className="space-y-1">
                    <div
                      role="img"
                      aria-label={
                        reviewSummary && reviewSummary.count > 0 && reviewSummary.average !== null
                          ? `Rated ${reviewSummary.average} out of 5 stars from ${reviewSummary.count} customer reviews`
                          : "Customer rated shapewear"
                      }
                      className="flex items-center gap-0.5"
                    >
                      {Array.from({ length: 5 }, (_, i) => (
                        <Star
                          key={i}
                          aria-hidden
                          className={
                            i <
                            (reviewSummary && reviewSummary.count > 0
                              ? displayStarCount(reviewSummary.average)
                              : 5)
                              ? "size-4 fill-gold text-gold"
                              : "size-4 fill-neutral-200 text-neutral-200"
                          }
                        />
                      ))}
                    </div>
                    <p className="text-sm text-neutral-600">
                      {reviewSummary && reviewSummary.count > 0 && reviewSummary.average !== null ? (
                        <>
                          <span className="font-bold text-neutral-900">
                            {reviewSummary.average.toFixed(1)}/5
                          </span>{" "}
                          from {reviewSummary.count} customer reviews
                        </>
                      ) : (
                        "Loved by women who wear shapewear every day"
                      )}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div
              aria-hidden
              className="animate-fade-up relative -mx-5 mt-10 aspect-[4/3] [animation-delay:120ms] sm:aspect-[16/10] lg:hidden"
            >
              <Image
                src="/images/brand/hero-editorial.jpg"
                alt=""
                fill
                loading="eager"
                sizes="100vw"
                className="object-cover object-[65%_32%]"
              />
              <HeroBadge
                circleId="hero-badge-circle-mobile"
                className="absolute -top-6 right-5 z-10"
              />
            </div>

            <div className="relative z-20 mt-5 rounded-3xl bg-white/95 p-5 shadow-lift ring-1 ring-neutral-200/60 backdrop-blur lg:absolute lg:bottom-10 lg:right-[3%] lg:mt-0 lg:w-80 xl:right-[4%]">
              <ul className="space-y-4">
                <li className="flex items-center gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-rose-100 text-rose-800">
                    <Truck className="size-5" aria-hidden />
                  </span>
                  <span>
                    <span className="block text-sm font-bold text-neutral-950">
                      Flat $10 tracked shipping
                    </span>
                    <span className="block text-xs text-neutral-500">
                      Tracked delivery on every order
                    </span>
                  </span>
                </li>
                <li className="flex items-center gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-rose-100 text-rose-800">
                    <RotateCcw className="size-5" aria-hidden />
                  </span>
                  <span>
                    <span className="block text-sm font-bold text-neutral-950">
                      30-day easy returns
                    </span>
                    <span className="block text-xs text-neutral-500">
                      Wrong size? Exchange or return it
                    </span>
                  </span>
                </li>
                <li className="flex items-center gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-rose-100 text-rose-800">
                    <ShieldCheck className="size-5" aria-hidden />
                  </span>
                  <span>
                    <span className="block text-sm font-bold text-neutral-950">
                      Secure checkout
                    </span>
                    <span className="block text-xs text-neutral-500">
                      Pay with Cash App or PayPal
                    </span>
                  </span>
                </li>
                <li>
                  <Link
                    href={ROUTES.FIT_FINDER}
                    className="group flex items-center gap-3"
                  >
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-rose-100 text-rose-800">
                      <Ruler className="size-5" aria-hidden />
                    </span>
                    <span className="flex-1">
                      <span className="block text-sm font-bold text-neutral-950 group-hover:text-rose-800">
                        Not sure your size?
                      </span>
                      <span className="block text-xs text-neutral-500">
                        Take the 30-second fit quiz
                      </span>
                    </span>
                    <ArrowRight
                      aria-hidden
                      className="size-4 shrink-0 text-rose-700 transition-transform group-hover:translate-x-0.5"
                    />
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* Featured products */}
        <section className="border-y border-neutral-200/70 bg-cream/70">
          <div className="mx-auto max-w-7xl space-y-10 px-5 py-20">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="space-y-2">
                <p className="flex items-center gap-3 text-xs font-bold uppercase tracking-[0.24em] text-rose-700">
                  Customer favorites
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
                Start with your goal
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
