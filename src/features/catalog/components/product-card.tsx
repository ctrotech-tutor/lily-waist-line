import Image from "next/image";
import Link from "next/link";
import { Package } from "lucide-react";

import { StarRating } from "@/features/reviews/components/star-rating";
import { ROUTE_BUILDERS } from "@/lib/config/routes";
import { cn } from "@/lib/utils";

import { formatPrice, getDiscountPercent, getStockState } from "../pricing";
import type { ProductSummary } from "../types";
import { WishlistButton } from "./wishlist-button";

interface ProductCardProps {
  product: ProductSummary;
  isWishlisted?: boolean;
}

const STOCK_LABEL = {
  "in-stock": { text: "In stock", dot: "bg-emerald-500", className: "text-emerald-700" },
  "low-stock": { text: "Low stock", dot: "bg-amber-500", className: "text-amber-700" },
  "out-of-stock": { text: "Out of stock", dot: "bg-neutral-300", className: "text-neutral-500" },
} as const;

/** Storefront product card (grid item). Server component + client heart. */
export function ProductCard({ product, isWishlisted = false }: ProductCardProps) {
  const href = ROUTE_BUILDERS.product(product.id, product.slug);
  const discount = getDiscountPercent(product.minPrice, product.compareAtPrice);
  const stock = STOCK_LABEL[getStockState(product.variants)];
  const sizes = [...new Set(product.variants.map((v) => v.size))];
  const hasPriceRange = product.maxPrice > product.minPrice;

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-[1.75rem] border border-neutral-200/80 bg-neutral-100 shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-lift">
      <div className="relative aspect-[4/5] overflow-hidden bg-blush">
        <Link href={href} aria-label={product.name} className="block size-full">
          {product.defaultImageUrl ? (
            <Image
              src={product.defaultImageUrl}
              alt={product.images[0]?.altText ?? product.name}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              className="object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <span className="flex size-full items-center justify-center text-neutral-500">
              <Package className="size-12" aria-hidden />
            </span>
          )}
        </Link>

        <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
          {discount && (
            <span className="rounded-full bg-rose-700 px-2.5 py-1 text-xs font-bold text-rose-50 shadow-soft">
              Save {discount}%
            </span>
          )}
          {product.totalStock === 0 && (
            <span className="rounded-full bg-rose-900/80 px-2.5 py-1 text-xs font-semibold text-white">
              Sold out
            </span>
          )}
        </div>

        <WishlistButton
          productId={product.id}
          initialWishlisted={isWishlisted}
          className="absolute right-3 top-3 z-10"
        />
      </div>

      <div className="flex flex-1 flex-col gap-1.5 p-5">
        <Link href={href} className="font-serif text-xl font-semibold leading-snug text-neutral-950 transition-colors hover:text-rose-300">
          <span className="line-clamp-2">{product.name}</span>
        </Link>
        {product.shortDescription && (
          <p className="line-clamp-2 text-sm text-neutral-500">{product.shortDescription}</p>
        )}

        {product.ratingCount > 0 && (
          <p className="flex items-center gap-1.5 text-xs text-neutral-500">
            <StarRating value={product.ratingAverage} sizeClass="size-3.5" />
            <span className="font-medium text-neutral-700">
              {product.ratingAverage?.toFixed(1)}
            </span>
            <span>({product.ratingCount} reviews)</span>
          </p>
        )}

        {sizes.length > 0 && (
          <p className="text-xs uppercase tracking-wide text-neutral-500">
            Sizes {sizes.join(" · ")}
          </p>
        )}

        <div className="mt-auto flex items-baseline gap-2 pt-1">
          <span className="text-lg font-bold text-neutral-950">
            {hasPriceRange && <span className="mr-1 text-xs font-normal text-neutral-500">from</span>}
            {formatPrice(product.minPrice, product.currency)}
            {hasPriceRange && (
              <span className="text-neutral-500"> – {formatPrice(product.maxPrice, product.currency)}</span>
            )}
          </span>
          {product.compareAtPrice && product.compareAtPrice > product.minPrice && (
            <span className="text-sm text-neutral-500 line-through">
              {formatPrice(product.compareAtPrice, product.currency)}
            </span>
          )}
        </div>

        <p className={cn("flex items-center gap-1.5 text-xs font-medium", stock.className)}>
          <span className={cn("size-1.5 rounded-full", stock.dot)} aria-hidden />
          {stock.text}
        </p>
      </div>
    </article>
  );
}
