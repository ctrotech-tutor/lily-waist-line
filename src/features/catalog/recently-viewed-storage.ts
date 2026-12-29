/**
 * Recently-viewed products kept in localStorage (browser-only, no
 * account needed). Newest first, deduplicated, capped at MAX_ENTRIES.
 */

export interface RecentlyViewedEntry {
  id: string;
  name: string;
  slug: string;
  imageUrl: string | null;
  priceLabel: string;
}

const STORAGE_KEY = "lwl-recently-viewed-v1";
const MAX_ENTRIES = 8;
const CHANGE_EVENT = "lwl-recently-viewed-changed";

let cachedRaw: string | null = null;
let cachedEntries: RecentlyViewedEntry[] = [];

const EMPTY: RecentlyViewedEntry[] = [];

function isEntry(value: unknown): value is RecentlyViewedEntry {
  if (!value || typeof value !== "object") return false;
  const entry = value as Record<string, unknown>;
  return (
    typeof entry.id === "string" &&
    typeof entry.name === "string" &&
    typeof entry.slug === "string" &&
    typeof entry.priceLabel === "string"
  );
}

function parseEntries(raw: string | null): RecentlyViewedEntry[] {
  if (!raw) return EMPTY;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return EMPTY;
    return parsed.filter(isEntry).slice(0, MAX_ENTRIES);
  } catch {
    return EMPTY;
  }
}

/**
 * Stable snapshot for useSyncExternalStore: returns the same array
 * reference until the stored value actually changes.
 */
export function getRecentlyViewedSnapshot(): RecentlyViewedEntry[] {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return cachedEntries;
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedEntries = parseEntries(raw);
  }
  return cachedEntries;
}

/** Subscribe to same-tab writes (custom event) and other tabs (storage). */
export function subscribeRecentlyViewed(onChange: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export const EMPTY_RECENTLY_VIEWED: RecentlyViewedEntry[] = EMPTY;

export function readRecentlyViewed(): RecentlyViewedEntry[] {
  return getRecentlyViewedSnapshot();
}

export function recordRecentlyViewed(entry: RecentlyViewedEntry): void {
  try {
    const next = [entry, ...readRecentlyViewed().filter((item) => item.id !== entry.id)].slice(
      0,
      MAX_ENTRIES,
    );
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {
    // Private mode / quota: recently viewed is a nicety, never an error.
  }
}
