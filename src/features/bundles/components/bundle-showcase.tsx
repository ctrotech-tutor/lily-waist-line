import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Package, Sparkles } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { formatPrice } from "@/features/catalog/pricing";
import { ROUTE_BUILDERS } from "@/lib/config/routes";

import type { BundleSummary } from "../queries";

function BundleCard({ bundle }: { bundle: BundleSummary }) {
  const firstProduct = bundle.products[0];
  if (!firstProduct) return null;

  const setTotal = bundle.products.reduce((sum, product) => sum + product.price, 0);
  const discountedTotal = setTotal * (1 - bundle.discountPercent / 100);

  return (
    <article className="brand-sheen overflow-hidden rounded-[2rem] border border-rose-200/70 bg-white shadow-card transition-shadow hover:shadow-lift">
      <div className="flex items-center justify-between gap-3 border-b border-rose-100 bg-gradient-to-r from-rose-50 to-cream px-6 py-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-rose-700">
            Complete the set
          </p>
          <h3 className="mt-1 font-serif text-3xl font-medium text-neutral-950">{bundle.name}</h3>
        </div>
        <span className="rounded-full bg-neutral-950 px-3.5 py-1.5 text-sm font-bold text-rose-50 shadow-soft">
          Save {bundle.discountPercent}%
        </span>
      </div>

      <div className="grid gap-6 p-6 lg:grid-cols-[1fr_280px]">
        <div className="grid grid-cols-3 gap-3">
          {bundle.products.slice(0, 3).map((product) => (
            <Link
              key={product.id}
              href={ROUTE_BUILDERS.product(product.id, product.slug)}
              className="group min-w-0"
            >
              <span className="relative block aspect-[4/5] overflow-hidden rounded-3xl bg-blush">
                {product.imageUrl ? (
                  <Image
                    src={product.imageUrl}
                    alt={product.name}
                    fill
                    sizes="(max-width: 768px) 33vw, 220px"
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  <span className="flex size-full items-center justify-center text-neutral-300">
                    <Package className="size-8" aria-hidden />
                  </span>
                )}
              </span>
              <span className="mt-2 block truncate text-sm font-medium text-neutral-950">
                {product.name}
              </span>
              <span className="text-sm text-neutral-500">{product.priceLabel}</span>
            </Link>
          ))}
        </div>

        <div className="flex flex-col justify-between gap-5">
          <div>
            <p className="text-sm leading-relaxed text-neutral-600">
              {bundle.description ??
                "Take one of each style and the set discount is applied automatically in your cart."}
            </p>
            <dl className="mt-4 space-y-1.5 text-sm">
              <div className="flex justify-between text-neutral-500">
                <dt>Set total</dt>
                <dd>{formatPrice(setTotal)}</dd>
              </div>
              <div className="flex justify-between font-semibold text-emerald-700">
                <dt>With bundle savings</dt>
                <dd>{formatPrice(discountedTotal)}</dd>
              </div>
            </dl>
            <p className="mt-2 text-xs leading-relaxed text-neutral-400">
              Starting prices shown. Your cart confirms the exact discount after you choose sizes.
            </p>
          </div>
          <Link
            href={ROUTE_BUILDERS.product(firstProduct.id, firstProduct.slug)}
            className={buttonVariants({ className: "w-full" })}
          >
            Build the set <ArrowRight aria-hidden />
          </Link>
        </div>
      </div>
    </article>
  );
}

/** Homepage activation strip for active bundles. Rendered only when bundles exist. */
export function BundleShowcase({ bundles }: { bundles: BundleSummary[] }) {
  if (bundles.length === 0) return null;

  return (
    <section className="mx-auto max-w-7xl px-5 py-20">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-rose-700">
            <Sparkles className="size-4" aria-hidden /> Bundle and save
          </p>
          <h2 className="font-serif text-4xl font-medium tracking-tight text-neutral-950 sm:text-5xl">Complete the <em className="italic text-rose-700">set</em></h2>
          <p className="max-w-xl text-sm text-neutral-500">
            One for gentle days, one for training, and one for maximum sculpt. The discount applies
            automatically when every style in the set is in your cart.
          </p>
        </div>
      </div>
      <div className="space-y-6">
        {bundles.slice(0, 2).map((bundle) => (
          <BundleCard key={bundle.id} bundle={bundle} />
        ))}
      </div>
    </section>
  );
}
