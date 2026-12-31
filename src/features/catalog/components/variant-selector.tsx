"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Loader2, ShoppingBag } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/config/routes";
import { cn } from "@/lib/utils";

import { addToCartAction } from "@/features/cart/actions";
import { trackStorefrontEvent } from "@/features/observability/client";
import { StockNotifyForm } from "@/features/stock-notifications/components/stock-notify-form";

import { formatPrice, getDiscountPercent } from "../pricing";
import type { ProductDetail } from "../types";
import { WishlistButton } from "./wishlist-button";

interface VariantSelectorProps {
  product: ProductDetail;
  isWishlisted?: boolean;
}

function uniqueInOrder(values: Array<string | null>): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const value of values) {
    if (value && !seen.has(value)) {
      seen.add(value);
      result.push(value);
    }
  }
  return result;
}

/**
 * Cascading size → compression → color selector. Changing a dimension
 * re-picks the first valid combination for the remaining dimensions, so
 * the selected variant (and its price/stock/SKU) is always coherent.
 * Price/stock/cart reflect the matched variant live.
 */
export function VariantSelector({ product, isWishlisted = false }: VariantSelectorProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const variants = product.variants;

  // Fit-finder deep links (?size=M&compression=HIGH) pre-pick the match.
  const requestedSize = searchParams?.get("size")?.trim().toUpperCase() ?? null;
  const requestedCompression =
    searchParams?.get("compression")?.trim().toUpperCase() ?? null;
  const matchesRequest = (v: (typeof variants)[number]) =>
    (!requestedSize || v.size.toUpperCase() === requestedSize) &&
    (!requestedCompression || v.compressionLevel.toUpperCase() === requestedCompression);
  const requestedVariant =
    requestedSize || requestedCompression
      ? (variants.find((v) => matchesRequest(v) && v.stockQuantity > 0) ??
        variants.find(matchesRequest) ??
        null)
      : null;

  const defaultVariant =
    requestedVariant ??
    variants.find((v) => v.stockQuantity > 0) ??
    variants[0] ??
    null;

  const [size, setSize] = React.useState<string | null>(defaultVariant?.size ?? null);
  const [compression, setCompression] = React.useState<string | null>(
    defaultVariant?.compressionLevel ?? null,
  );
  const [color, setColor] = React.useState<string | null>(defaultVariant?.color ?? null);
  const [quantity, setQuantity] = React.useState(1);
  const [adding, setAdding] = React.useState(false);
  const buyBoxRef = React.useRef<HTMLDivElement | null>(null);
  const [buyBoxOnScreen, setBuyBoxOnScreen] = React.useState(true);

  React.useEffect(() => {
    const node = buyBoxRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => setBuyBoxOnScreen(entry.isIntersecting),
      { threshold: 0 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const hasColors = variants.some((v) => v.color);

  const sizes = uniqueInOrder(variants.map((v) => v.size));
  const compressions = uniqueInOrder(variants.map((v) => v.compressionLevel));
  const colors = uniqueInOrder(variants.map((v) => v.color));

  const matches = (v: (typeof variants)[number], s: string | null, c: string | null, col: string | null) =>
    (s === null || v.size === s) &&
    (c === null || v.compressionLevel === c) &&
    (col === null || v.color === col);

  const availableCompressions = uniqueInOrder(
    variants.filter((v) => matches(v, size, null, color)).map((v) => v.compressionLevel),
  );
  const availableColors = hasColors
    ? uniqueInOrder(variants.filter((v) => matches(v, size, compression, null)).map((v) => v.color))
    : [];

  const selectedVariant =
    variants.find((v) => matches(v, size, compression, color)) ?? null;

  const pickSize = (nextSize: string) => {
    setSize(nextSize);
    const first = variants.find((v) => matches(v, nextSize, compression, color));
    if (!first) {
      const forSize = variants.find((v) => v.size === nextSize);
      if (forSize) {
        setCompression(forSize.compressionLevel);
        setColor(forSize.color);
      }
    }
    setQuantity(1);
  };

  const pickCompression = (nextCompression: string) => {
    setCompression(nextCompression);
    const first = variants.find((v) => matches(v, size, nextCompression, color));
    if (!first) {
      const forCombo = variants.find(
        (v) => v.size === size && v.compressionLevel === nextCompression,
      );
      if (forCombo) setColor(forCombo.color);
    }
    setQuantity(1);
  };

  const pickColor = (nextColor: string) => {
    setColor(nextColor);
    setQuantity(1);
  };

  /*
   * APG radio-group keyboard pattern shared by all three dimensions:
   * one tab stop per group, arrows move and select (skipping disabled
   * options), Home and End jump to the first and last enabled option.
   */
  const onOptionKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const target = event.target;
    if (!(target instanceof HTMLButtonElement) || target.getAttribute("role") !== "radio") return;
    const options = Array.from(
      event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]:not(:disabled)'),
    );
    const index = options.indexOf(target);
    if (index < 0) return;

    let nextIndex: number | null = null;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      nextIndex = index >= options.length - 1 ? 0 : index + 1;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      nextIndex = index <= 0 ? options.length - 1 : index - 1;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = options.length - 1;
    }
    if (nextIndex === null) return;

    event.preventDefault();
    const next = options[nextIndex];
    next?.focus();
    next?.click();
  };

  const basePrice = product.basePrice;
  const effectivePrice = selectedVariant
    ? (selectedVariant.price ?? basePrice)
    : product.minPrice;
  const discount = getDiscountPercent(effectivePrice, product.compareAtPrice);
  const stock = selectedVariant?.stockQuantity ?? 0;
  const lowThreshold = selectedVariant?.lowStockThreshold ?? 5;
  const maxQuantity = Math.max(1, Math.min(99, stock));

  const handleAddToCart = async () => {
    if (!selectedVariant) {
      toast.error("Please choose a size and compression level.");
      return;
    }
    setAdding(true);
    try {
      const result = await addToCartAction({
        variantId: selectedVariant.id,
        quantity,
      });
      if (!result.success) {
        if (result.code === "UNAUTHORIZED") {
          router.push(
            `${ROUTES.LOGIN}?redirectTo=${encodeURIComponent(pathname ?? ROUTES.SHOP)}`,
          );
        } else {
          toast.error(result.error);
        }
        return;
      }
      trackStorefrontEvent({
        eventType: "add_to_cart",
        productId: product.id,
        variantId: selectedVariant.id,
        metadata: {
          source: "product_page",
          quantity: result.data.quantity,
          capped: result.data.capped,
        },
      });
      toast.success(
        result.data.capped
          ? `Added to cart. Quantity adjusted to available stock (${result.data.quantity}).`
          : "Added to cart.",
      );
      router.refresh();
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setAdding(false);
    }
  };

  if (variants.length === 0) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-neutral-500">This product has no purchasable variants yet.</p>
        <WishlistButton productId={product.id} initialWishlisted={isWishlisted} size="lg" />
      </div>
    );
  }

  return (
    <>
      <div className="space-y-6">
        {/* Price */}
      <div className="flex flex-wrap items-baseline gap-2.5">
        <span className="font-serif text-4xl font-semibold tracking-tight text-neutral-950 sm:text-[2.75rem]">
          {formatPrice(effectivePrice, product.currency)}
        </span>
        {product.compareAtPrice && product.compareAtPrice > effectivePrice && (
          <span className="text-lg text-neutral-500 line-through">
            {formatPrice(product.compareAtPrice, product.currency)}
          </span>
        )}
        {discount && (
          <span className="rounded-full bg-rose-700 px-3 py-1 text-xs font-bold text-rose-50 shadow-soft">
            Save {discount}%
          </span>
        )}
      </div>

      {/* Size */}
      <div className="space-y-2">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-neutral-500">
          Size{size && <span className="normal-case tracking-normal text-rose-300">: {size}</span>}
        </p>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Size" onKeyDown={onOptionKeyDown}>
          {sizes.map((option, index) => (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={size === option}
              tabIndex={size === option || (!size && index === 0) ? 0 : -1}
              onClick={() => pickSize(option)}
              className={cn(
                "min-h-11 min-w-12 rounded-full border px-4 py-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600",
                size === option
                  ? "border-rose-800 bg-rose-800 text-rose-50 shadow-soft"
                  : "border-neutral-300 bg-neutral-100/80 text-neutral-800 shadow-card hover:border-rose-400 hover:text-rose-200",
              )}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      {/* Compression */}
      <div className="space-y-2">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-neutral-500">
          Compression
          {compression && <span className="normal-case tracking-normal text-rose-300">: {compression}</span>}
        </p>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Compression level" onKeyDown={onOptionKeyDown}>
          {compressions.map((option, index) => {
            const disabled = !availableCompressions.includes(option);
            return (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={compression === option}
                disabled={disabled}
                tabIndex={
                  !disabled &&
                  (compression === option ||
                    (!compression &&
                      index ===
                        compressions.findIndex((candidate) =>
                          availableCompressions.includes(candidate),
                        )))
                  ? 0
                  : -1
                }
                onClick={() => pickCompression(option)}
                className={cn(
                  "min-h-11 rounded-full border px-4 py-3 text-sm font-medium capitalize transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 disabled:cursor-not-allowed disabled:opacity-35",
                  compression === option
                    ? "border-rose-800 bg-rose-800 text-rose-50 shadow-soft"
                    : "border-neutral-300 bg-neutral-100/80 text-neutral-800 shadow-card hover:border-rose-400 hover:text-rose-200",
                )}
              >
                {option.toLowerCase()}
              </button>
            );
          })}
        </div>
      </div>

      {/* Color */}
      {hasColors && (
        <div className="space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-neutral-500">
            Color{color && <span className="normal-case tracking-normal text-rose-300">: {color}</span>}
          </p>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Color" onKeyDown={onOptionKeyDown}>
            {colors.map((option, index) => {
              const disabled = !availableColors.includes(option);
              return (
                <button
                  key={option}
                  type="button"
                  role="radio"
                  aria-checked={color === option}
                  disabled={disabled}
                  tabIndex={
                    !disabled &&
                    (color === option ||
                      (!color &&
                        index ===
                          colors.findIndex((candidate) => availableColors.includes(candidate))))
                    ? 0
                    : -1
                  }
                  onClick={() => pickColor(option)}
                  className={cn(
                    "min-h-11 rounded-full border px-4 py-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 disabled:cursor-not-allowed disabled:opacity-35",
                    color === option
                      ? "border-rose-800 bg-rose-800 text-rose-50 shadow-soft"
                      : "border-neutral-300 bg-neutral-100/80 text-neutral-800 shadow-card hover:border-rose-400 hover:text-rose-200",
                  )}
                >
                  {option}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Stock + SKU */}
      <div className="space-y-1">
        {selectedVariant ? (
          stock <= 0 ? (
            <p className="text-sm font-medium text-rose-400">Out of stock for this combination</p>
          ) : stock <= lowThreshold ? (
            <p className="text-sm font-medium text-amber-700">
              Only {stock} left in stock. Order soon.
            </p>
          ) : (
            <p className="text-sm font-medium text-emerald-700">In stock, ready to ship</p>
          )
        ) : (
          <p className="text-sm text-neutral-500">Select a combination to see availability.</p>
        )}
        {selectedVariant && <p className="text-xs text-neutral-500">SKU {selectedVariant.sku}</p>}
        {selectedVariant && stock <= 0 && (
          <StockNotifyForm
            productId={product.id}
            variantId={selectedVariant.id}
            variantLabel={`${selectedVariant.size} · ${selectedVariant.compressionLevel}${
              selectedVariant.color ? ` · ${selectedVariant.color}` : ""
            }`}
          />
        )}
      </div>

      {/* Quantity + actions */}
      <div ref={buyBoxRef} className="flex flex-wrap items-stretch gap-3">
        <div className="flex items-center rounded-full border border-neutral-300 bg-neutral-100 shadow-card transition-all focus-within:border-rose-700 focus-within:ring-4 focus-within:ring-rose-600/20">
          <button
            type="button"
            aria-label="Decrease quantity"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            disabled={quantity <= 1}
            className="flex h-12 w-11 items-center justify-center rounded-full text-lg text-neutral-700 transition-colors hover:text-rose-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 disabled:opacity-30"
          >
            −
          </button>
          <input
            type="number"
            min={1}
            max={maxQuantity}
            value={quantity}
            aria-label="Quantity"
            onChange={(e) => {
              const value = Number(e.target.value);
              if (Number.isFinite(value)) {
                setQuantity(Math.max(1, Math.min(maxQuantity, Math.floor(value))));
              }
            }}
            className="h-12 w-10 border-x border-neutral-200 bg-transparent text-center text-sm font-medium focus-visible:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          />
          <button
            type="button"
            aria-label="Increase quantity"
            onClick={() => setQuantity((q) => Math.min(maxQuantity, q + 1))}
            disabled={quantity >= maxQuantity}
            className="flex h-12 w-11 items-center justify-center rounded-full text-lg text-neutral-700 transition-colors hover:text-rose-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 disabled:opacity-30"
          >
            +
          </button>
        </div>

        <Button
          type="button"
          size="lg"
          onClick={handleAddToCart}
          disabled={!selectedVariant || stock <= 0 || adding}
          className="flex-1 sm:flex-none sm:px-10"
        >
          {adding ? (
            <Loader2 className="animate-spin" aria-hidden />
          ) : (
            <ShoppingBag aria-hidden />
          )}
          {adding ? "Adding…" : stock <= 0 ? "Out of stock" : "Add to cart"}
        </Button>

        <WishlistButton productId={product.id} initialWishlisted={isWishlisted} size="lg" />
      </div>

        <p className="text-xs text-neutral-500">
          Free returns within 30 days. Cart quantities are capped at available stock.
        </p>
      </div>

      {selectedVariant && !buyBoxOnScreen && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-neutral-200/80 bg-porcelain/95 shadow-lift backdrop-blur lg:hidden">
          <div className="mx-auto flex max-w-7xl items-center gap-3 px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-neutral-950">{product.name}</p>
              <p className="truncate text-xs text-neutral-500">
                {selectedVariant.size} · {selectedVariant.compressionLevel}
                {selectedVariant.color ? ` · ${selectedVariant.color}` : ""}
              </p>
            </div>
            <span className="shrink-0 font-serif text-lg font-bold text-neutral-950">
              {formatPrice(effectivePrice, product.currency)}
            </span>
            <Button
              type="button"
              onClick={handleAddToCart}
              disabled={stock <= 0 || adding}
              className="shrink-0"
            >
              {adding ? (
                <Loader2 className="animate-spin" aria-hidden />
              ) : (
                <ShoppingBag aria-hidden />
              )}
              {stock <= 0 ? "Out of stock" : "Add to cart"}
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
