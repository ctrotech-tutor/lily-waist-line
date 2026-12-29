import { CheckoutSkeleton } from "@/components/ui/page-skeletons";

/** Checkout skeleton with form and summary columns reserved. */
export default function CheckoutLoading() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <CheckoutSkeleton />
    </div>
  );
}
