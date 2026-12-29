import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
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
      <div className="space-y-2">
        <h1 className="font-serif text-3xl tracking-tight text-neutral-950 sm:text-4xl">
          Shop by goal
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-neutral-500">
          Start with what your body needs, not just a size chart. Pick a goal and every trainer
          here was chosen for it.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-3">
        {GOAL_COLLECTIONS.map((collection) => {
          const count = filterByCollection(products, collection).length;
          return (
            <Link
              key={collection.slug}
              href={ROUTE_BUILDERS.collection(collection.slug)}
              className="group rounded-2xl border border-neutral-200 bg-white p-6 transition-shadow hover:shadow-lg"
            >
              <h2 className="font-serif text-2xl text-neutral-950">{collection.name}</h2>
              <p className="mt-1 text-sm font-medium text-rose-700">{collection.tagline}</p>
              <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-neutral-600">
                {collection.description}
              </p>
              <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-neutral-950">
                {count > 0 ? `Shop ${count} ${count === 1 ? "trainer" : "trainers"}` : "Explore"}
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
              </span>
            </Link>
          );
        })}
      </div>

      <div className="flex flex-col items-start justify-between gap-4 rounded-2xl bg-neutral-950 px-6 py-8 text-white sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <Sparkles className="mt-0.5 size-6 shrink-0 text-rose-300" aria-hidden />
          <div>
            <h2 className="font-serif text-xl">Not sure which goal fits?</h2>
            <p className="mt-1 max-w-md text-sm leading-relaxed text-white/70">
              Answer three quick questions and we will match you with a trainer, a compression
              level, and a size. Takes about 30 seconds.
            </p>
          </div>
        </div>
        <Link
          href={ROUTES.FIT_FINDER}
          className={cn(buttonVariants({ size: "lg" }), "shrink-0 bg-rose-700 hover:bg-rose-800")}
        >
          Find my fit
        </Link>
      </div>
    </div>
  );
}
