import type { Metadata } from "next";
import Link from "next/link";
import { Heart } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { ProductGrid } from "@/features/catalog/components/product-grid";
import { getWishlistProducts } from "@/features/catalog/queries";
import { requireUser } from "@/lib/auth";
import { ROUTES } from "@/lib/config/routes";

export const metadata: Metadata = { title: "Wishlist — Lily Waist Line" };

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
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="font-serif text-3xl tracking-tight text-neutral-950 sm:text-4xl">
          Your wishlist
        </h1>
        <p className="text-sm text-neutral-500">
          {products.length > 0
            ? `${products.length} saved ${products.length === 1 ? "item" : "items"} — tap the heart on any product to remove it.`
            : "Products you save will appear here."}
        </p>
      </div>

      {products.length > 0 ? (
        <ProductGrid products={products} wishlistIds={products.map((p) => p.id)} />
      ) : (
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-neutral-300 bg-white px-6 py-16 text-center">
          <span className="flex size-14 items-center justify-center rounded-full bg-rose-50 text-rose-700">
            <Heart className="size-7" aria-hidden />
          </span>
          <div className="space-y-1.5">
            <h2 className="font-serif text-2xl text-neutral-950">Nothing saved yet</h2>
            <p className="mx-auto max-w-sm text-sm text-neutral-500">
              Tap the heart on any product to save it here for later.
            </p>
          </div>
          <Link href={ROUTES.SHOP} className={buttonVariants({ size: "lg" })}>
            Start shopping
          </Link>
        </div>
      )}
    </div>
  );
}
