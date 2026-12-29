"use client";

import * as React from "react";

import {
  recordRecentlyViewed,
  type RecentlyViewedEntry,
} from "../recently-viewed-storage";

/** Mounted on product pages: quietly remembers the visit. Renders nothing. */
export function RecordRecentlyViewed({ entry }: { entry: RecentlyViewedEntry }) {
  React.useEffect(() => {
    recordRecentlyViewed(entry);
    // Entry identity is stable per product page render; record once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entry.id]);
  return null;
}
