import { cn } from "@/lib/utils";

/**
 * Shared loading skeletons (Tier 6 phase 5). Rose and blush blocks keep
 * the loading state inside the brand system, and every block reserves
 * its final space so navigation does not jump when data lands.
 * Decorative only: each root is aria-hidden and labelled by its route
 * loading wrapper.
 */

function Bar({ className }: { className?: string }) {
  return <div aria-hidden className={cn("animate-pulse rounded-full bg-rose-900", className)} />;
}

function Block({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn("animate-pulse rounded-[1.35rem] bg-rose-900/80", className)}
    />
  );
}

function PageHeaderSkeleton() {
  return (
    <div className="space-y-3">
      <Bar className="h-3 w-28 bg-rose-200/80" />
      <Bar className="h-11 w-64 max-w-full rounded-xl" />
      <Bar className="h-4 w-96 max-w-full bg-rose-900/70" />
    </div>
  );
}

/** Product grid skeleton for shop, collections, wishlist, and home. */
export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="space-y-8" aria-hidden>
      <PageHeaderSkeleton />
      <div className="grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: count }).map((_, index) => (
          <div key={index} className="space-y-3">
            <Block className="aspect-[4/5] rounded-[1.75rem]" />
            <Bar className="h-4 w-3/4" />
            <Bar className="h-4 w-1/3 bg-rose-900/70" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Two-column detail skeleton for product and content pages. */
export function DetailSkeleton() {
  return (
    <div className="space-y-8" aria-hidden>
      <PageHeaderSkeleton />
      <div className="grid items-start gap-8 lg:grid-cols-2">
        <Block className="aspect-[4/5] w-full rounded-[2rem]" />
        <div className="space-y-4">
          <Bar className="h-9 w-3/4 rounded-xl" />
          <Bar className="h-5 w-32" />
          <Bar className="h-4 w-full bg-rose-900/70" />
          <Bar className="h-4 w-5/6 bg-rose-900/70" />
          <div className="flex flex-wrap gap-2 pt-2">
            <Bar className="h-10 w-20 rounded-full bg-rose-200/70" />
            <Bar className="h-10 w-20 rounded-full bg-rose-200/70" />
            <Bar className="h-10 w-20 rounded-full bg-rose-200/70" />
          </div>
          <Block className="mt-4 h-13 w-full rounded-full" />
        </div>
      </div>
    </div>
  );
}

/** Card list skeleton for account and order pages. */
export function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-6" aria-hidden>
      <PageHeaderSkeleton />
      <div className="divide-y divide-rose-100 rounded-[1.5rem] border border-rose-800/90 bg-neutral-100 shadow-card">
        {Array.from({ length: rows }).map((_, index) => (
          <div key={index} className="flex items-center gap-4 px-5 py-4">
            <Block className="size-11 shrink-0 rounded-full" />
            <div className="min-w-0 flex-1 space-y-2">
              <Bar className="h-4 w-1/3" />
              <Bar className="h-3 w-1/2 bg-rose-900/70" />
            </div>
            <Bar className="hidden h-6 w-20 rounded-full sm:block" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Form skeleton for auth, checkout, and editor navigations. */
export function FormSkeleton() {
  return (
    <div className="space-y-6" aria-hidden>
      <PageHeaderSkeleton />
      <div className="space-y-5 rounded-[1.5rem] border border-rose-800/90 bg-neutral-100 p-6 shadow-card">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="space-y-2">
            <Bar className="h-3 w-24" />
            <Block className="h-11 rounded-2xl" />
          </div>
        ))}
        <Block className="h-12 rounded-full" />
      </div>
    </div>
  );
}

/** Checkout skeleton: form column plus summary column. */
export function CheckoutSkeleton() {
  return (
    <div className="space-y-8" aria-hidden>
      <PageHeaderSkeleton />
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-5 rounded-[1.5rem] border border-rose-800/90 bg-neutral-100 p-6 shadow-card">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="space-y-2">
              <Bar className="h-3 w-28" />
              <Block className="h-11 rounded-2xl" />
            </div>
          ))}
        </div>
        <div className="space-y-4 rounded-[1.5rem] border border-rose-800/90 bg-neutral-100 p-6 shadow-card">
          <Bar className="h-5 w-32 rounded-lg" />
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="flex items-center gap-3">
              <Block className="size-12 shrink-0 rounded-xl" />
              <Bar className="h-4 flex-1" />
              <Bar className="h-4 w-12" />
            </div>
          ))}
          <Bar className="h-4 w-full bg-rose-900/70" />
          <Block className="h-12 rounded-full" />
        </div>
      </div>
    </div>
  );
}
