import { ListSkeleton } from "@/components/ui/page-skeletons";

/** Account list skeleton while profile, orders, or loyalty data loads. */
export default function AccountLoading() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <ListSkeleton />
    </div>
  );
}
