import { Reveal } from "@/components/ui/reveal";

import type { ProductSummary } from "../types";
import { ProductCard } from "./product-card";

interface ProductGridProps {
  products: ProductSummary[];
  /** Ids the signed-in user has wishlisted (empty for guests). */
  wishlistIds?: string[];
}

/**
 * Responsive product grid with per-card wishlist state. Cards reveal
 * with a short stagger as the grid scrolls into view (progressive:
 * visible immediately when JavaScript or motion is unavailable).
 */
export function ProductGrid({ products, wishlistIds = [] }: ProductGridProps) {
  const wishlisted = new Set(wishlistIds);
  return (
    <div className="grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
      {products.map((product, index) => (
        <Reveal key={product.id} className="h-full" delay={Math.min(index % 4, 3) * 60}>
          <ProductCard product={product} isWishlisted={wishlisted.has(product.id)} />
        </Reveal>
      ))}
    </div>
  );
}
