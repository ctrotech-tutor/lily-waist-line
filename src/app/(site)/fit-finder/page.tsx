import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Sparkles } from "lucide-react";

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

/** Fit finder: short quiz up front, personalized match when answers arrive. */
export default async function FitFinderPage({ searchParams }: FitFinderPageProps) {
  const answers = parseFitAnswers(await searchParams);

  if (!answers) {
    return (
      <div className="space-y-8">
        <div className="space-y-2 text-center">
          <h1 className="font-serif text-3xl tracking-tight text-neutral-950 sm:text-4xl">
            Find your perfect fit
          </h1>
          <p className="mx-auto max-w-xl text-sm leading-relaxed text-neutral-500">
            Tell us your goal, your experience, and how firm you like it. We will match you with
            a trainer, a compression level, and a size, with the reasoning in plain English.
          </p>
        </div>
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
      (product) => hasFitVariant(product) && product.variants.some((v) => v.stockQuantity > 0),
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
    <div className="mx-auto max-w-3xl space-y-8">
      <div className="space-y-2 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-800">
          <Sparkles className="size-3.5" aria-hidden /> Your fit match
        </span>
        <h1 className="font-serif text-3xl tracking-tight text-neutral-950 sm:text-4xl">
          {collection ? collection.name : "Your match"}
        </h1>
        <p className="text-sm text-neutral-600">
          Compression:{" "}
          <span className="font-semibold text-neutral-950">
            {compressionLabel(recommendation.compressionLevel)}
          </span>
          {recommendation.size && (
            <>
              {" · "}Size:{" "}
              <span className="font-semibold text-neutral-950">{recommendation.size}</span>
            </>
          )}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BadgeCheck className="size-5 text-rose-700" aria-hidden />
            Why this fits you
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-neutral-700">
            {recommendation.notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-neutral-600">
            Still deciding?{" "}
            <Link href={ROUTES.SIZE_GUIDE} className="font-medium text-rose-700 underline-offset-4 hover:underline">
              Read the size guide
            </Link>{" "}
            or{" "}
            <Link href={ROUTES.FIT_FINDER} className="font-medium text-rose-700 underline-offset-4 hover:underline">
              retake the fit finder
            </Link>
            .
          </p>
        </CardContent>
      </Card>

      {bestMatch ? (
        <>
          <div>
            <h2 className="mb-4 font-serif text-2xl text-neutral-950">Your best match</h2>
            <ProductGrid products={[bestMatch]} wishlistIds={wishlistIds} />
            {productHref && (
              <div className="mt-5 text-center">
                <Link href={productHref} className={cn(buttonVariants({ size: "lg" }))}>
                  View it in size {recommendation.size ?? "options"} ·{" "}
                  {compressionLabel(recommendation.compressionLevel)}
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
                <p className="mt-2 text-xs text-neutral-500">
                  We pre-picked your size and compression on the product page. You can change
                  them any time before adding to cart.
                </p>
              </div>
            )}
          </div>

          {collectionProducts.length > 1 && (
            <div>
              <h2 className="mb-4 font-serif text-2xl text-neutral-950">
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
        <Card>
          <CardContent className="space-y-4 px-6 py-10 text-center">
            <p className="font-medium text-neutral-900">
              No trainer in this goal is listed right now
            </p>
            <p className="mx-auto max-w-md text-sm leading-relaxed text-neutral-500">
              Your fit is noted:{" "}
              {recommendation.size ? `size ${recommendation.size}, ` : ""}
              {compressionLabel(recommendation.compressionLevel)} compression. Browse the full
              shop or check the whole collection when new stock lands.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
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
