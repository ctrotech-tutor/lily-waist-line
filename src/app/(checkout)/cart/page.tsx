import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Package, ShoppingBag } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CartItemControls } from "@/features/cart/components/cart-item-controls";
import { getCartDetails } from "@/features/cart/queries";
import { formatPrice } from "@/features/catalog/pricing";
import { BeginCheckoutButton } from "@/features/checkout/components/begin-checkout-button";
import { FLAT_SHIPPING_AMOUNT } from "@/features/checkout/totals";
import { requireVerifiedUser } from "@/lib/auth";
import { ROUTES } from "@/lib/config/routes";

export const metadata: Metadata = { title: "Your cart" };

export default async function CartPage() {
  const user = await requireVerifiedUser();
  const cart = await getCartDetails(user.id).catch((error) => {
    console.error("[cart] query failed:", error);
    return { items: [], subtotal: 0, itemCount: 0, bundleDiscount: { totalDiscount: 0, applied: [] } };
  });

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="font-serif text-4xl font-medium tracking-tight text-neutral-950 sm:text-5xl">Your <em className="italic text-rose-700">cart</em></h1>
        <p className="text-sm text-neutral-500">
          {cart.itemCount > 0
            ? `${cart.itemCount} ${cart.itemCount === 1 ? "item" : "items"}. Quantities update as soon as you change them.`
            : "Items you add will appear here."}
        </p>
      </div>

      {cart.items.length === 0 ? (
        <div className="flex flex-col items-center gap-4 rounded-[2rem] border border-dashed border-rose-300 bg-white px-6 py-16 text-center shadow-card">
          <span className="flex size-14 items-center justify-center rounded-full bg-rose-100 text-rose-800">
            <ShoppingBag className="size-7" aria-hidden />
          </span>
          <div className="space-y-1.5">
            <h2 className="font-serif text-3xl font-medium text-neutral-950">Your cart is empty</h2>
            <p className="mx-auto max-w-sm text-sm text-neutral-500">
              Browse the collection and find a fit that feels right. We&apos;ll help with sizing if you need it.
            </p>
          </div>
          <Link href={ROUTES.SHOP} className={buttonVariants({ size: "lg" })}>
            Start shopping
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
          <div className="space-y-4">
            {cart.items.map((item) => (
              <Card key={item.id}>
                <CardContent className="flex gap-4 pt-5">
                  <span className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-neutral-100 sm:size-24">
                    {item.product.imageUrl ? (
                      <Image
                        src={item.product.imageUrl}
                        alt={item.product.name}
                        fill
                        sizes="96px"
                        className="object-cover"
                      />
                    ) : (
                      <span className="flex size-full items-center justify-center text-neutral-300">
                        <Package className="size-8" aria-hidden />
                      </span>
                    )}
                  </span>

                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <Link
                          href={`/product/${item.product.id}/${item.product.slug}`}
                          className="font-medium leading-snug text-neutral-950 hover:text-rose-800"
                        >
                          <span className="line-clamp-2">{item.product.name}</span>
                        </Link>
                        <p className="mt-0.5 text-sm text-neutral-500">
                          Size {item.variant.size} · {item.variant.compressionLevel}
                          {item.variant.color ? ` · ${item.variant.color}` : ""}
                        </p>
                        <p className="text-xs text-neutral-400">SKU {item.variant.sku}</p>
                      </div>
                      <p className="shrink-0 font-semibold text-neutral-950">
                        {formatPrice(item.lineTotal)}
                      </p>
                    </div>

                    <p className="text-xs text-neutral-400">
                      {formatPrice(item.unitPrice)} each
                      {item.variant.stockQuantity <= item.variant.lowStockThreshold && (
                        <span className="ml-2 font-medium text-amber-700">
                          Only {item.variant.stockQuantity} left
                        </span>
                      )}
                    </p>

                    <CartItemControls
                      cartItemId={item.id}
                      quantity={item.quantity}
                      maxQuantity={item.variant.stockQuantity}
                    />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="space-y-4 lg:sticky lg:top-24 lg:self-start">
            <Card>
              <CardContent className="space-y-4 pt-6">
                <h2 className="font-serif text-xl text-neutral-950">Summary</h2>
                <dl className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-neutral-500">Subtotal ({cart.itemCount} items)</dt>
                    <dd className="font-medium">{formatPrice(cart.subtotal)}</dd>
                  </div>
                  {cart.bundleDiscount.applied.map((applied) => (
                    <div key={applied.bundleId} className="flex justify-between text-emerald-700">
                      <dt>
                        Bundle savings: {applied.name}
                        {applied.sets > 1 ? ` ×${applied.sets}` : ""}
                      </dt>
                      <dd className="font-medium">−{formatPrice(applied.discountAmount)}</dd>
                    </div>
                  ))}
                  <div className="flex justify-between">
                    <dt className="text-neutral-500">Shipping</dt>
                    <dd className="font-medium">{formatPrice(FLAT_SHIPPING_AMOUNT)} flat</dd>
                  </div>
                  <div className="flex justify-between border-t border-neutral-100 pt-2 text-base">
                    <dt className="font-semibold text-neutral-950">Estimated total</dt>
                    <dd className="font-semibold text-neutral-950">
                      {formatPrice(
                        Math.max(0, cart.subtotal - cart.bundleDiscount.totalDiscount) +
                          FLAT_SHIPPING_AMOUNT,
                      )}
                    </dd>
                  </div>
                </dl>
                <BeginCheckoutButton />
                <p className="text-center text-xs leading-relaxed text-neutral-400">
                  Items are reserved for 15 minutes once you start checkout.
                </p>
                <Link
                  href={ROUTES.SHOP}
                  className="block text-center text-sm font-medium text-rose-700 underline-offset-4 hover:underline"
                >
                  Continue shopping
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
