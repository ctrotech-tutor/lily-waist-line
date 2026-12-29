/**
 * Pure auth policy helpers (framework-free, unit-tested).
 * No imports from next/supabase/prisma - safe to run anywhere.
 */

export interface AuthUserLike {
  email?: string | null;
  email_confirmed_at?: string | null;
  user_metadata?: Record<string, unknown> | null;
  app_metadata?: Record<string, unknown> | null;
}

function metaString(metadata: Record<string, unknown> | null | undefined, key: string): string {
  const value = metadata?.[key];
  return typeof value === "string" ? value.trim() : "";
}

/**
 * Best display name for a Supabase Auth user, from provider metadata.
 * Google sends full_name/name/picture; email signup sends first_name/last_name.
 */
export function deriveFullName(user: AuthUserLike): string {
  const meta = user.user_metadata;
  const fullName =
    metaString(meta, "full_name") ||
    metaString(meta, "name") ||
    [metaString(meta, "first_name"), metaString(meta, "last_name")]
      .filter(Boolean)
      .join(" ");
  if (fullName) return fullName;

  const email = user.email?.trim();
  if (email) {
    const local = email.split("@")[0]?.replace(/[._-]+/g, " ").trim();
    if (local) return local;
  }
  return "User";
}

/** Google/<> OAuth accounts arrive with email_confirmed_at set by the provider. */
export function isAuthEmailVerified(user: AuthUserLike): boolean {
  return Boolean(user.email_confirmed_at);
}

/**
 * Sanitize a user-supplied post-auth redirect target.
 * Only same-site absolute paths are allowed - no protocol-relative or
 * absolute URLs (open-redirect protection).
 */
export function sanitizeNextPath(
  next: string | null | undefined,
  fallback = "/account",
): string {
  if (!next) return fallback;
  if (!next.startsWith("/") || next.startsWith("//") || next.includes("\\")) {
    return fallback;
  }
  // Strip any URL scheme smuggled after the slash (e.g. /https://evil.com).
  if (/^\/[a-z][a-z0-9+.-]*:/i.test(next)) return fallback;
  return next;
}
