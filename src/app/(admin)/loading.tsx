/** Admin table/page skeleton while server data loads. */
export default function AdminLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading">
      <div className="h-9 w-44 animate-pulse rounded-lg bg-neutral-200" />
      <div className="space-y-3 rounded-2xl border border-neutral-200 bg-white p-5">
        {Array.from({ length: 5 }).map((_, index) => (
          <div key={index} className="flex items-center gap-4">
            <div className="h-4 flex-1 animate-pulse rounded bg-neutral-200" />
            <div className="h-4 w-24 animate-pulse rounded bg-neutral-200" />
            <div className="h-4 w-16 animate-pulse rounded bg-neutral-200" />
          </div>
        ))}
      </div>
    </div>
  );
}
