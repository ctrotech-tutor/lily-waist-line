import Image from "next/image";
import Link from "next/link";
import { RotateCcw, ShieldCheck, Truck } from "lucide-react";

import { SiteHeader } from "@/components/layout/site-header";
import { buttonVariants } from "@/components/ui/button";
import { ProductGrid } from "@/features/catalog/components/product-grid";
import { getFeaturedProducts, getWishlistProductIds } from "@/features/catalog/queries";
import { getCurrentUser } from "@/lib/auth";
import { ROUTES } from "@/lib/config/routes";

const PERKS = [
  {
    icon: Truck,
    title: "Fast, tracked shipping",
    text: "Every order ships with tracking and delivery updates by email.",
  },
  {
    icon: RotateCcw,
    title: "30-day easy returns",
    text: "Wrong size? Exchange or return within 30 days, hassle-free.",
  },
  {
    icon: ShieldCheck,
    title: "Secure checkout",
    text: "Your payment details stay protected with encrypted checkout.",
  },
] as const;

export default async function HomePage() {
  let featured: Awaited<ReturnType<typeof getFeaturedProducts>> = [];
  try {
    featured = await getFeaturedProducts(4);
  } catch (error) {
    console.error("[home] featured products query failed:", error);
  }

  const user = await getCurrentUser().catch(() => null);
  const wishlistIds = user
    ? await getWishlistProductIds(user.id).catch(() => [])
    : [];

  return (
    <div className="min-h-screen bg-white">
      <SiteHeader />

      <main>
        {/* Hero */}
        <section className="mx-auto grid max-w-7xl items-center gap-10 px-5 pb-16 pt-12 lg:grid-cols-2 lg:pt-20">
          <div className="space-y-6">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rose-700">
              Premium waist trainers
            </p>
            <h1 className="font-serif text-4xl leading-tight tracking-tight text-neutral-950 sm:text-5xl">
              Sculpt confidence. Wear transformation.
            </h1>
            <p className="max-w-lg text-base leading-relaxed text-neutral-600">
              Premium waist trainers crafted for the modern woman — supportive compression,
              breathable fabrics, and fits designed to move with you.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href={ROUTES.SHOP} className={buttonVariants({ size: "lg" })}>
                Shop the collection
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
                  Customer favorites, refreshed for the season.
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
                <p className="font-medium text-neutral-900">The collection is being prepared</p>
                <p className="mx-auto mt-1 max-w-sm text-sm text-neutral-500">
                  Our newest trainers land here soon — check the shop for the latest arrivals.
                </p>
              </div>
            )}
          </div>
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
      </main>

      <footer className="border-t border-neutral-200 bg-neutral-950 py-10 text-center text-sm text-neutral-400">
        <p>© {new Date().getFullYear()} Lily Waist Line. All rights reserved.</p>
      </footer>
    </div>
  );
}
