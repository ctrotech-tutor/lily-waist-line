import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Heart } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { ProductGrid } from "@/features/catalog/components/product-grid";
import { getWishlistProducts } from "@/features/catalog/queries";
import { requireUser } from "@/lib/auth";
import { ROUTES } from "@/lib/config/routes";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Wishlist" };

/**
 * Signed-in user's wishlist. Middleware already gates /wishlist to
 * verified users; requireUser() re-checks server-side.
 */
export default async function WishlistPage() {
  const user = await requireUser(ROUTES.WISHLIST);
  const products = await getWishlistProducts(user.id).catch((error) => {
    console.error("[wishlist] query failed:", error);
    return [];
  });

  return (
    <div className="space-y-10">
      <div className="max-w-2xl space-y-4">
        <p className="flex items-center gap-3 text-[0.7rem] font-bold uppercase tracking-[0.22em] text-rose-700">
          <span aria-hidden className="h-px w-8 bg-gold" />
          Saved for later
        </p>
        <h1 className="font-serif text-4xl leading-[1.08] tracking-tight text-neutral-950 sm:text-5xl">
          Your <em className="italic text-rose-800">wishlist</em>
        </h1>
        <p className="text-neutral-500">
          {products.length > 0
            ? `${products.length} saved ${products.length === 1 ? "item" : "items"}. Tap the heart on any product to remove it.`
            : "Products you save will appear here."}
        </p>
      </div>

      {products.length > 0 ? (
        <ProductGrid products={products} wishlistIds={products.map((p) => p.id)} />
      ) : (
        <div className="brand-sheen flex flex-col items-center gap-5 rounded-[2rem] border border-rose-100 bg-gradient-to-br from-white to-blush/50 px-6 py-16 text-center shadow-soft">
          <span className="flex size-16 items-center justify-center rounded-full bg-rose-100 text-rose-800">
            <Heart className="size-7" aria-hidden />
          </span>
          <div className="space-y-2">
            <h2 className="font-serif text-3xl tracking-tight text-neutral-950">
              Nothing saved yet
            </h2>
            <p className="mx-auto max-w-sm text-sm leading-relaxed text-neutral-500">
              Tap the heart on any product to save it here for later.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link href={ROUTES.SHOP} className={cn(buttonVariants({ size: "lg" }))}>
              Start shopping <ArrowRight className="size-4" aria-hidden />
            </Link>
            <Link href={ROUTES.COLLECTIONS} className={buttonVariants({ size: "lg", variant: "outline" })}>
              Browse collections
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
