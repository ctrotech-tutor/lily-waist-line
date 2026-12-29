import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Check, Clock3, Ruler, Sparkles } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { filterByCollection, getGoalCollection } from "@/features/catalog/collections";
import { ProductGrid } from "@/features/catalog/components/product-grid";
import { getCatalogProducts, getWishlistProductIds } from "@/features/catalog/queries";
import {
  buildRecommendation,
  compressionLabel,
  parseFitAnswers,
} from "@/features/fit-finder/recommend";
import { FitQuiz } from "@/features/fit-finder/components/fit-quiz";
import { getCurrentUser } from "@/lib/auth";
import { ROUTE_BUILDERS, ROUTES } from "@/lib/config/routes";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Fit finder",
  description:
    "Answer three quick questions and we will match you with a waist trainer, compression level, and size. About 30 seconds.",
};

export const dynamic = "force-dynamic";

interface FitFinderPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

const FIT_PERKS = [
  { icon: Clock3, text: "Four short steps, about 30 seconds start to finish." },
  { icon: Sparkles, text: "A personal match for your goal, firmness, and size." },
  { icon: Ruler, text: "Waist measurement or your usual size, your pick." },
] as const;

/** Fit finder: short quiz up front, personalized match when answers arrive. */
export default async function FitFinderPage({ searchParams }: FitFinderPageProps) {
  const answers = parseFitAnswers(await searchParams);

  if (!answers) {
    return (
      <div className="space-y-12">
        <section className="grid items-center gap-8 lg:grid-cols-2 lg:gap-12">
          <div className="space-y-5">
            <p className="flex items-center gap-3 text-[0.7rem] font-bold uppercase tracking-[0.22em] text-rose-700">
              <span aria-hidden className="h-px w-8 bg-gold" />
              Fit finder
            </p>
            <h1 className="font-serif text-4xl leading-[1.08] tracking-tight text-neutral-950 sm:text-5xl">
              Find your <em className="italic text-rose-800">perfect fit</em>
            </h1>
            <p className="max-w-lg leading-relaxed text-neutral-600">
              Tell us your goal, your experience, and how firm you like it. We will match you
              with a trainer, a compression level, and a size, with the reasoning in plain
              English.
            </p>
            <ul className="space-y-3 pt-1">
              {FIT_PERKS.map((perk) => (
                <li key={perk.text} className="flex items-center gap-3 text-sm text-neutral-700">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-rose-100 text-rose-800">
                    <perk.icon className="size-4" aria-hidden />
                  </span>
                  {perk.text}
                </li>
              ))}
            </ul>
          </div>
          <div className="relative overflow-hidden rounded-[2rem] shadow-lift">
            <Image
              src="/images/brand/fit-finder.jpg"
              alt="A blush pink waist trainer folded beside a measuring tape and dried roses"
              width={1200}
              height={1200}
              priority
              sizes="(max-width: 1024px) calc(100vw - 40px), 50vw"
              className="aspect-[4/3] w-full object-cover lg:aspect-[5/4]"
            />
          </div>
        </section>
        <FitQuiz />
      </div>
    );
  }

  const recommendation = buildRecommendation(answers);
  const collection = getGoalCollection(recommendation.collectionSlug);

  const result = await getCatalogProducts({
    sort: "featured",
    page: 1,
    pageSize: 48,
  }).catch(() => null);
  const collectionProducts = collection
    ? filterByCollection(result?.products ?? [], collection)
    : [];

  const hasFitVariant = (product: (typeof collectionProducts)[number]) =>
    product.variants.some(
      (variant) =>
        variant.compressionLevel.toUpperCase() === recommendation.compressionLevel &&
        (recommendation.size === null || variant.size.toUpperCase() === recommendation.size),
    );
  const bestMatch =
    collectionProducts.find(
      (product) =>
        hasFitVariant(product) && product.variants.some((v) => v.stockQuantity > 0),
    ) ??
    collectionProducts.find(hasFitVariant) ??
    collectionProducts[0] ??
    null;

  const user = await getCurrentUser().catch(() => null);
  const wishlistIds = user ? await getWishlistProductIds(user.id).catch(() => []) : [];

  const fitParams = new URLSearchParams();
  if (recommendation.size) fitParams.set("size", recommendation.size);
  fitParams.set("compression", recommendation.compressionLevel);
  const productHref = bestMatch
    ? `${ROUTE_BUILDERS.product(bestMatch.id, bestMatch.slug)}?${fitParams.toString()}`
    : null;

  return (
    <div className="mx-auto max-w-3xl space-y-10">
      <div className="space-y-4 text-center">
        <Badge variant="soft" className="px-3.5 py-1.5">
          <Sparkles className="size-3.5" aria-hidden /> Your fit match
        </Badge>
        <h1 className="font-serif text-4xl tracking-tight text-neutral-950 sm:text-5xl">
          {collection ? collection.name : "Your match"}
        </h1>
        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          <span className="rounded-full border border-rose-200 bg-white px-4 py-1.5 text-sm text-neutral-600 shadow-card">
            Compression:{" "}
            <span className="font-bold text-rose-900">
              {compressionLabel(recommendation.compressionLevel)}
            </span>
          </span>
          {recommendation.size && (
            <span className="rounded-full border border-rose-200 bg-white px-4 py-1.5 text-sm text-neutral-600 shadow-card">
              Size: <span className="font-bold text-rose-900">{recommendation.size}</span>
            </span>
          )}
        </div>
      </div>

      <Card className="brand-sheen border-rose-100 bg-gradient-to-br from-rose-50 via-white to-blush/50 shadow-soft">
        <CardHeader>
          <CardTitle className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-full bg-rose-700 text-white">
              <BadgeCheck className="size-4.5" aria-hidden />
            </span>
            Why this fits you
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-3">
            {recommendation.notes.map((note) => (
              <li key={note} className="flex gap-3 text-sm leading-relaxed text-neutral-800">
                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-gold-soft/70 text-neutral-900">
                  <Check className="size-3" aria-hidden />
                </span>
                {note}
              </li>
            ))}
          </ul>
          <p className="mt-6 border-t border-rose-100 pt-4 text-sm text-neutral-600">
            Still deciding?{" "}
            <Link href={ROUTES.SIZE_GUIDE} className="font-semibold text-rose-800 underline-offset-4 hover:underline">
              Read the size guide
            </Link>{" "}
            or{" "}
            <Link href={ROUTES.FIT_FINDER} className="font-semibold text-rose-800 underline-offset-4 hover:underline">
              retake the fit finder
            </Link>
            .
          </p>
        </CardContent>
      </Card>

      {bestMatch ? (
        <>
          <div>
            <h2 className="mb-5 font-serif text-3xl tracking-tight text-neutral-950">
              Your <em className="italic text-rose-800">best match</em>
            </h2>
            <ProductGrid products={[bestMatch]} wishlistIds={wishlistIds} />
            {productHref && (
              <div className="mt-6 text-center">
                <Link href={productHref} className={cn(buttonVariants({ size: "lg" }))}>
                  View it in size {recommendation.size ?? "options"} ·{" "}
                  {compressionLabel(recommendation.compressionLevel)}
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
                <p className="mt-2.5 text-xs text-neutral-500">
                  We pre-picked your size and compression on the product page. You can change
                  them any time before adding to cart.
                </p>
              </div>
            )}
          </div>

          {collectionProducts.length > 1 && (
            <div>
              <h2 className="mb-5 font-serif text-3xl tracking-tight text-neutral-950">
                Also in {collection?.name}
              </h2>
              <ProductGrid
                products={collectionProducts.filter((product) => product.id !== bestMatch.id)}
                wishlistIds={wishlistIds}
              />
            </div>
          )}
        </>
      ) : (
        <Card className="border-dashed border-rose-200 bg-white shadow-card">
          <CardContent className="space-y-4 px-6 py-12 text-center">
            <p className="font-serif text-2xl text-neutral-950">
              No trainer in this goal is listed right now
            </p>
            <p className="mx-auto max-w-md text-sm leading-relaxed text-neutral-500">
              Your fit is noted:{" "}
              {recommendation.size ? `size ${recommendation.size}, ` : ""}
              {compressionLabel(recommendation.compressionLevel)} compression. Browse the full
              shop or check the whole collection when new stock lands.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-1">
              <Link href={ROUTES.SHOP} className={buttonVariants({ variant: "outline" })}>
                Browse all trainers
              </Link>
              {collection && (
                <Link href={ROUTE_BUILDERS.collection(collection.slug)} className={buttonVariants()}>
                  Open the {collection.name} collection
                </Link>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
