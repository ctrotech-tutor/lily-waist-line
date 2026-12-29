"use client";

import * as React from "react";
import { usePathname, useSearchParams } from "next/navigation";

import { trackStorefrontEvent } from "../client";
import { derivePageEvent } from "../policy";

/**
 * Records one first-party page or product view per navigation. Query
 * changes count as new navigations too (for example, submitting the fit
 * quiz lands on /fit-finder with result parameters), so this reads both
 * the pathname and the search params. The inner component is wrapped in
 * Suspense by the exported tracker so useSearchParams never bails out
 * the surrounding page.
 */
function StorefrontPageTrackerInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const seen = React.useRef<Set<string>>(new Set());

  React.useEffect(() => {
    if (!pathname) return;
    const search = searchParams?.toString() ?? "";
    const key = search ? `${pathname}?${search}` : pathname;
    if (seen.current.has(key)) return;
    seen.current.add(key);

    const event = derivePageEvent(pathname, search ? `?${search}` : "");
    if (event) trackStorefrontEvent(event);
  }, [pathname, searchParams]);

  return null;
}

export function StorefrontPageTracker() {
  return (
    <React.Suspense fallback={null}>
      <StorefrontPageTrackerInner />
    </React.Suspense>
  );
}
