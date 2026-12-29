import { FormSkeleton } from "@/components/ui/page-skeletons";

/** Auth form skeleton while an auth segment loads. */
export default function AuthLoading() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <FormSkeleton />
    </div>
  );
}
