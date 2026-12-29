import { ProductGridSkeleton } from "@/components/ui/page-skeletons";

/** Product-grid skeleton for shop, collection, and wishlist navigations. */
export default function ShopLoading() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <ProductGridSkeleton />
    </div>
  );
}
