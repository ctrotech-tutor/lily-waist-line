import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Reveal } from "@/components/ui/reveal";
import { filterByCollection, GOAL_COLLECTIONS } from "@/features/catalog/collections";
import { getCatalogProducts } from "@/features/catalog/queries";
import { ROUTE_BUILDERS, ROUTES } from "@/lib/config/routes";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Shop by goal",
  description:
    "Waist trainers by goal: postpartum recovery, everyday comfort, and maximum sculpt. Not sure where to start? Take the 30-second fit finder.",
};

export const dynamic = "force-dynamic";

/** Shop-by-goal hub: the three collections with live product counts. */
export default async function CollectionsPage() {
  const result = await getCatalogProducts({
    sort: "featured",
    page: 1,
    pageSize: 48,
  }).catch(() => null);
  const products = result?.products ?? [];

  return (
    <div className="space-y-10">
      <div className="space-y-3">
        <p className="flex items-center gap-3 text-xs font-bold uppercase tracking-[0.24em] text-rose-700">
          <span aria-hidden className="h-px w-10 bg-gold" /> Collections
        </p>
        <h1 className="font-serif text-4xl font-medium tracking-tight text-neutral-950 sm:text-5xl">
          Shop by <em className="italic text-rose-700">goal</em>
        </h1>
        <p className="max-w-2xl leading-relaxed text-neutral-500">
          Start with what your body needs, not just a size chart. Pick a goal and every trainer
          here was chosen for it.
        </p>
      </div>

      <Reveal>
      <div className="grid gap-6 sm:grid-cols-3">
        {GOAL_COLLECTIONS.map((collection) => {
          const count = filterByCollection(products, collection).length;
          const image =
            collection.slug === "postpartum"
              ? "/images/brand/product-postpartum.jpg"
              : collection.slug === "everyday"
                ? "/images/brand/product-everyday.jpg"
                : "/images/brand/product-sculpt.jpg";
          return (
            <Link
              key={collection.slug}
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
                <h2 className="font-serif text-3xl font-medium text-neutral-950">{collection.name}</h2>
                <span className="mt-1 block text-sm font-bold text-rose-700">{collection.tagline}</span>
                <span className="mt-3 line-clamp-3 block text-sm leading-relaxed text-neutral-600">
                  {collection.description}
                </span>
                <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-neutral-950">
                  {count > 0 ? `Shop ${count} ${count === 1 ? "trainer" : "trainers"}` : "Explore"}
                  <ArrowRight className="size-4 text-rose-700 transition-transform group-hover:translate-x-0.5" aria-hidden />
                </span>
              </span>
            </Link>
          );
        })}
      </div>
      </Reveal>

      <Reveal>
      <div className="brand-sheen grid overflow-hidden rounded-[2.5rem] bg-neutral-950 text-white shadow-lift lg:grid-cols-2">
        <div className="relative min-h-56">
          <Image
            src="/images/brand/lifestyle-fit.jpg"
            alt="Woman checking her fit in a bright mirror vanity"
            fill
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover"
          />
        </div>
        <div className="flex flex-col items-start justify-center gap-4 p-8 sm:p-12">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.24em] text-rose-200">
            <Sparkles className="size-4 text-gold-soft" aria-hidden /> The fit finder
          </p>
          <h2 className="font-serif text-4xl font-medium leading-tight">
            Not sure which goal <em className="italic text-rose-300">fits?</em>
          </h2>
          <p className="max-w-md leading-relaxed text-neutral-300">
            Answer three quick questions and we will match you with a trainer, a compression
            level, and a size. Takes about 30 seconds.
          </p>
          <Link
            href={ROUTES.FIT_FINDER}
            className={cn(buttonVariants({ size: "lg" }), "shrink-0 bg-rose-600 hover:bg-rose-500")}
          >
            Find my fit <ArrowRight aria-hidden />
          </Link>
        </div>
      </div>
      </Reveal>
    </div>
  );
}
