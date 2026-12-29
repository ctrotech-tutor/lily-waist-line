"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Loader2, Package, PackageCheck, ShoppingBag } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { addToCartAction } from "@/features/cart/actions";
import { trackStorefrontEvent } from "@/features/observability/client";
import { ROUTE_BUILDERS, ROUTES } from "@/lib/config/routes";
import { cn } from "@/lib/utils";

import type { BundleSummary } from "../queries";

interface BundlePanelProps {
  /** Bundles for this product, partners only (current product removed). */
  bundles: BundleSummary[];
}

function BundleCard({ bundle }: { bundle: BundleSummary }) {
  const router = useRouter();
  const pathname = usePathname();
  const [checked, setChecked] = React.useState<Set<string>>(
    () =>
      new Set(
        bundle.products
          .filter((product) => product.defaultVariant && product.defaultVariant.stockQuantity > 0)
          .map((product) => product.id),
      ),
  );
  const [adding, setAdding] = React.useState(false);

  const toggle = (productId: string) => {
    setChecked((current) => {
      const next = new Set(current);
      if (next.has(productId)) next.delete(productId);
      else next.add(productId);
      return next;
    });
  };

  const handleAddSet = async () => {
    const targets = bundle.products.filter(
      (product) =>
        checked.has(product.id) &&
        product.defaultVariant &&
        product.defaultVariant.stockQuantity > 0,
    );
    if (targets.length === 0) {
      toast.error("Pick at least one in-stock partner to add.");
      return;
    }
    setAdding(true);
    let added = 0;
    try {
      for (const product of targets) {
        const result = await addToCartAction({
          variantId: product.defaultVariant!.id,
          quantity: 1,
        });
        if (!result.success) {
          if (result.code === "UNAUTHORIZED") {
            router.push(
              `${ROUTES.LOGIN}?redirectTo=${encodeURIComponent(pathname ?? ROUTES.SHOP)}`,
            );
            return;
          }
          toast.error(result.error);
          continue;
        }
        added += 1;
      }
      if (added > 0) {
        trackStorefrontEvent({
          eventType: "bundle_set_added",
          productId: targets[0]?.id ?? null,
          variantId: targets[0]?.defaultVariant?.id ?? null,
          metadata: {
            source: "bundle_panel",
            bundleId: bundle.id,
            selectedCount: targets.length,
            partnerCount: bundle.products.length,
          },
        });
        toast.success(
          added === 1
            ? "Added to your cart. Add this trainer too and the set discount applies."
            : `Added ${added} trainers. Add this trainer too and the set discount applies in your cart.`,
        );
        router.refresh();
      }
    } finally {
      setAdding(false);
    }
  };

  return (
    <Card className="brand-sheen border-rose-200/80 shadow-soft">
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2">
          <PackageCheck className="size-5 text-rose-700" aria-hidden />
          Complete the set: {bundle.name}
          <span className="rounded-full bg-rose-700 px-2.5 py-0.5 text-xs font-bold text-rose-50 shadow-soft">
            Save {bundle.discountPercent}%
          </span>
        </CardTitle>
        <p className="text-sm text-neutral-500">
          {bundle.description ??
            `Take every piece together and ${bundle.discountPercent}% comes off the set in your cart. We add each partner in the size shown; different size? Open its product page instead.`}
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <ul className="divide-y divide-neutral-100">
          {bundle.products.map((product) => {
            const purchasable =
              product.defaultVariant !== null && product.defaultVariant.stockQuantity > 0;
            return (
              <li key={product.id} className="flex items-center gap-3 py-2.5">
                <input
                  type="checkbox"
                  checked={checked.has(product.id)}
                  disabled={!purchasable}
                  onChange={() => toggle(product.id)}
                  aria-label={`Include ${product.name} in the set`}
                  className="size-4 shrink-0 accent-rose-700"
                />
                <Link
                  href={ROUTE_BUILDERS.product(product.id, product.slug)}
                  className="relative size-14 shrink-0 overflow-hidden rounded-2xl bg-blush shadow-card"
                >
                  {product.imageUrl ? (
                    <Image src={product.imageUrl} alt="" fill sizes="48px" className="object-cover" />
                  ) : (
                    <span className="flex size-full items-center justify-center text-neutral-300">
                      <Package className="size-5" aria-hidden />
                    </span>
                  )}
                </Link>
                <span className="min-w-0 flex-1">
                  <Link
                    href={ROUTE_BUILDERS.product(product.id, product.slug)}
                    className="block truncate text-sm font-medium text-neutral-950 hover:text-rose-800"
                  >
                    {product.name}
                  </Link>
                  <span className="block text-xs text-neutral-500">
                    {purchasable
                      ? product.defaultVariant?.label
                      : "Currently out of stock"}
                  </span>
                </span>
                <span className="shrink-0 text-sm font-medium text-neutral-950">
                  {product.priceLabel}
                </span>
              </li>
            );
          })}
        </ul>
        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" onClick={handleAddSet} disabled={adding} className={cn(checked.size === 0 && "opacity-60")}>
            {adding ? <Loader2 className="animate-spin" aria-hidden /> : <ShoppingBag aria-hidden />}
            {adding ? "Adding…" : "Add selected to cart"}
          </Button>
          <p className="text-xs text-neutral-500">
            The {bundle.discountPercent}% set discount applies automatically once every piece is
            in your cart.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

/** "Complete the set" panels for bundles containing the current product. */
export function BundlePanel({ bundles }: BundlePanelProps) {
  if (bundles.length === 0) return null;
  return (
    <div className="space-y-5">
      {bundles.map((bundle) => (
        <BundleCard key={bundle.id} bundle={bundle} />
      ))}
    </div>
  );
}
