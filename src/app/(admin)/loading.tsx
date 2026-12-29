/** Admin table/page skeleton while server data loads. */
export default function AdminLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading">
      <div className="space-y-2.5">
        <div className="h-3 w-24 animate-pulse rounded-full bg-rose-100" />
        <div className="h-10 w-52 animate-pulse rounded-xl bg-rose-100" />
        <div className="h-4 w-72 max-w-full animate-pulse rounded-full bg-rose-50" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="h-24 animate-pulse rounded-[1.5rem] border border-rose-100/70 bg-white shadow-card" />
        ))}
      </div>
      <div className="space-y-3 rounded-[1.5rem] border border-rose-100/80 bg-white p-5 shadow-card">
        {Array.from({ length: 5 }).map((_, index) => (
          <div key={index} className="flex items-center gap-4">
            <div className="h-4 flex-1 animate-pulse rounded-full bg-rose-50" />
            <div className="h-4 w-24 animate-pulse rounded-full bg-rose-50" />
            <div className="h-4 w-16 animate-pulse rounded-full bg-rose-100" />
          </div>
        ))}
      </div>
    </div>
  );
}
