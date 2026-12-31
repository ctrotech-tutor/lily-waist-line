"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { Search } from "lucide-react";

import { ROUTE_BUILDERS } from "@/lib/config/routes";

import {
  EMPTY_RECENTLY_VIEWED,
  getRecentlyViewedSnapshot,
  subscribeRecentlyViewed,
} from "../recently-viewed-storage";

interface RecentlyViewedRailProps {
  /** Hide this product from its own rail (typically the current page). */
  excludeId?: string;
  title?: string;
  /** Nested inside an existing page container: skip section chrome. */
  bare?: boolean;
}

/**
 * "Recently viewed" rail from localStorage. Renders nothing until the
 * browser reports history, so signed-out first visits stay clean.
 */
export function RecentlyViewedRail({
  excludeId,
  title = "Recently viewed",
  bare = false,
}: RecentlyViewedRailProps) {
  const all = React.useSyncExternalStore(
    subscribeRecentlyViewed,
    getRecentlyViewedSnapshot,
    () => EMPTY_RECENTLY_VIEWED,
  );
  const entries = excludeId ? all.filter((entry) => entry.id !== excludeId) : all;

  if (entries.length === 0) return null;

  const scroller = (
    <>
      <h2 className="font-serif text-2xl tracking-tight text-neutral-950">{title}</h2>
      <div className="-mx-5 mt-6 flex gap-4 overflow-x-auto px-5 pb-2">
          {entries.map((entry) => (
            <Link
              key={entry.id}
              href={ROUTE_BUILDERS.product(entry.id, entry.slug)}
              className="group w-44 shrink-0"
            >
              {entry.imageUrl ? (
                <Image
                  src={entry.imageUrl}
                  alt={entry.name}
                  width={176}
                  height={176}
                  className="aspect-square w-full rounded-2xl bg-neutral-100 object-cover transition-transform group-hover:scale-[1.02]"
                />
              ) : (
                <span className="flex aspect-square w-full items-center justify-center rounded-2xl bg-neutral-100 text-neutral-500">
                  <Search className="size-6" aria-hidden />
                </span>
              )}
              <span className="mt-2.5 block line-clamp-2 text-sm font-medium leading-snug text-neutral-950 group-hover:text-rose-300">
                {entry.name}
              </span>
              <span className="mt-0.5 block text-sm text-neutral-500">
                from {entry.priceLabel}
              </span>
            </Link>
          ))}
      </div>
    </>
  );

  if (bare) {
    return (
      <div aria-label={title} className="mt-4">
        {scroller}
      </div>
    );
  }

  return (
    <section aria-label={title} className="border-t border-neutral-100">
      <div className="mx-auto max-w-7xl px-5 py-14">{scroller}</div>
    </section>
  );
}
