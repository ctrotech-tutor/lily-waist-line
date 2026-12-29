import { DetailSkeleton } from "@/components/ui/page-skeletons";

/** Branded route skeleton while any uncovered segment loads. */
export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-7xl px-5 py-8 lg:py-10" aria-busy="true" aria-label="Loading">
      <DetailSkeleton />
    </div>
  );
}
