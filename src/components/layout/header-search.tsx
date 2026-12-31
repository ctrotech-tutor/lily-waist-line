"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Search, SearchX } from "lucide-react";

import { ROUTE_BUILDERS, ROUTES } from "@/lib/config/routes";
import { cn } from "@/lib/utils";

interface Suggestion {
  id: string;
  name: string;
  slug: string;
  imageUrl: string | null;
  priceLabel: string;
}

/**
 * Header search box with live product suggestions. Typing fetches up to
 * six matching trainers; Enter or "See all results" lands on /shop?q=.
 */
export function HeaderSearch({ className }: { className?: string }) {
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const [suggestions, setSuggestions] = React.useState<Suggestion[] | null>(null);
  const [open, setOpen] = React.useState(false);
  const wrapperRef = React.useRef<HTMLDivElement | null>(null);
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  // The header renders this component twice (desktop + mobile rows), so
  // ids must be unique per instance for label/ARIA references to be valid.
  const uid = React.useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const inputId = `header-search-input-${uid}`;
  const panelId = `header-search-panel-${uid}`;

  React.useEffect(() => {
    const trimmed = query.trim();
    // Panel visibility already requires 2+ chars, so stale results can
    // stay cached while the box is effectively empty.
    if (trimmed.length < 2) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      fetch(`/api/search/suggestions?q=${encodeURIComponent(trimmed)}`, {
        signal: controller.signal,
      })
        .then((response) => (response.ok ? response.json() : { suggestions: [] }))
        .then((data: { suggestions?: Suggestion[] }) => {
          setSuggestions(data.suggestions ?? []);
          setOpen(true);
        })
        .catch(() => {
          // Aborted (newer keystroke) or offline: keep the last state.
        });
    }, 200);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  React.useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    setOpen(false);
    router.push(`${ROUTES.SHOP}?q=${encodeURIComponent(trimmed)}`);
  };

  const showPanel = open && query.trim().length >= 2 && suggestions !== null;

  return (
    <div ref={wrapperRef} className={cn("relative", className)}>
      <form onSubmit={submit} role="search">
        <label htmlFor={inputId} className="sr-only">
          Search trainers
        </label>
        <Search
          className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-neutral-500"
          aria-hidden
        />
        <input
          ref={inputRef}
          id={inputId}
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onFocus={() => suggestions !== null && setOpen(true)}
          onKeyDown={(event) => {
            if (event.key === "Escape") setOpen(false);
          }}
          placeholder="Search trainers"
          autoComplete="off"
          className="h-11 w-full rounded-full border border-rose-300/40 bg-neutral-100/90 pl-10 pr-4 text-sm text-neutral-900 shadow-soft backdrop-blur outline-none transition-all placeholder:text-neutral-500 hover:border-rose-300 focus-visible:border-rose-400 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-rose-400/30"
        />
      </form>

      {showPanel && (
        <div
          id={panelId}
          role="region"
          aria-label="Search suggestions"
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              setOpen(false);
              inputRef.current?.focus();
            }
          }}
          className="animate-fade-up absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-rose-800 bg-neutral-100 shadow-lift"
        >
          {suggestions.length > 0 ? (
            <>
              <ul className="max-h-80 divide-y divide-neutral-100 overflow-y-auto">
                {suggestions.map((suggestion) => (
                  <li key={suggestion.id}>
                    <Link
                      href={ROUTE_BUILDERS.product(suggestion.id, suggestion.slug)}
                      onClick={() => setOpen(false)}
                      className="flex min-h-14 items-center gap-3 rounded-xl px-4 py-2.5 transition-colors hover:bg-rose-900 focus-visible:bg-rose-900"
                    >
                      {suggestion.imageUrl ? (
                        <Image
                          src={suggestion.imageUrl}
                          alt=""
                          width={40}
                          height={40}
                          className="size-10 shrink-0 rounded-lg object-cover"
                        />
                      ) : (
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-neutral-100 text-neutral-500">
                          <Search className="size-4" aria-hidden />
                        </span>
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-neutral-950">
                          {suggestion.name}
                        </span>
                        <span className="block text-xs text-neutral-500">
                          from {suggestion.priceLabel}
                        </span>
                      </span>
                      <ArrowRight className="size-4 shrink-0 text-neutral-500" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
              <Link
                href={`${ROUTES.SHOP}?q=${encodeURIComponent(query.trim())}`}
                onClick={() => setOpen(false)}
                className="block bg-rose-900/70 px-4 py-3 text-center text-sm font-semibold text-rose-400 transition-colors hover:bg-rose-900"
              >
                See all results for “{query.trim()}”
              </Link>
            </>
          ) : (
            <div className="flex items-center gap-3 px-4 py-4 text-sm text-neutral-600">
              <SearchX className="size-5 shrink-0 text-neutral-500" aria-hidden />
              <span>
                Nothing matches “{query.trim()}” yet. Try “sculpt”, “comfort”, or browse the{" "}
                <Link
                  href={ROUTES.SHOP}
                  onClick={() => setOpen(false)}
                  className="font-semibold text-rose-400 underline-offset-4 hover:underline"
                >
                  full shop
                </Link>
                .
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
