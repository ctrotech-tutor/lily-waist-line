/**
 * Abandoned-cart reminder policy. Pure + unit-tested.
 *
 * A reminder goes out when the cart has been untouched for at least
 * CART_REMINDER_AGE_MS and no reminder has been sent since the last
 * cart activity. Touching the cart again resets the clock naturally.
 */

export const CART_REMINDER_AGE_MS = 24 * 60 * 60 * 1000;

export interface CartReminderCandidate {
  /** Newest updatedAt across the user's cart items. */
  latestItemActivityAt: Date | string;
  lastCartReminderAt: Date | string | null;
  itemCount: number;
}

function toTime(value: Date | string): number {
  return value instanceof Date ? value.getTime() : new Date(value).getTime();
}

export function decideCartReminder(
  candidate: CartReminderCandidate,
  now: Date = new Date(),
): boolean {
  if (candidate.itemCount <= 0) return false;
  const latest = toTime(candidate.latestItemActivityAt);
  if (!Number.isFinite(latest)) return false;
  if (now.getTime() - latest < CART_REMINDER_AGE_MS) return false;
  if (candidate.lastCartReminderAt) {
    const last = toTime(candidate.lastCartReminderAt);
    if (Number.isFinite(last) && last >= latest) return false;
  }
  return true;
}
