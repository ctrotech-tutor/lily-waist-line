import { ROUTES } from "./routes";

/**
 * Admin-subdomain routing helpers.
 *
 * `admin.lilywaistline.com` serves the admin panel directly: middleware
 * rewrites bare admin paths on that host to their `/admin/...`
 * equivalents (see src/middleware.ts). `www` stays canonical and keeps
 * serving everything, including `/admin`.
 */
export const ADMIN_HOSTNAMES = ["admin.lilywaistline.com", "admin.localhost"] as const;

export function isAdminHost(hostHeader: string | null | undefined): boolean {
  if (!hostHeader) return false;
  const host = hostHeader.split(":")[0]?.trim().toLowerCase();
  return !!host && (ADMIN_HOSTNAMES as readonly string[]).includes(host);
}

/** Paths that stay unprefixed on the admin host (auth flow, assets, APIs). */
const UNPREFIXED_PREFIXES = [
  ROUTES.LOGIN,
  ROUTES.SIGNUP,
  ROUTES.FORGOT_PASSWORD,
  ROUTES.RESET_PASSWORD,
  ROUTES.VERIFY_EMAIL,
  ROUTES.AUTH_CALLBACK,
  ROUTES.ACCESS_DENIED,
  "/_next/",
  "/api/",
  "/static/",
  "/images/",
  "/fonts/",
] as const;

function isUnprefixed(pathname: string): boolean {
  if (UNPREFIXED_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(prefix))) {
    return true;
  }
  // Static files (robots.txt, favicon.ico, ...) keep their real path.
  const lastSegment = pathname.slice(pathname.lastIndexOf("/") + 1);
  return lastSegment.includes(".");
}

/**
 * Returns the rewritten pathname for admin-host requests, or null when
 * the request should pass through unchanged (non-admin hosts, already
 * prefixed `/admin` paths, auth/API/asset paths).
 */
export function adminHostRewritePath(
  hostHeader: string | null | undefined,
  pathname: string,
): string | null {
  if (!isAdminHost(hostHeader)) return null;
  if (pathname === ROUTES.ADMIN || pathname.startsWith(`${ROUTES.ADMIN}/`)) return null;
  if (pathname === "/") return ROUTES.ADMIN;
  if (isUnprefixed(pathname)) return null;
  return `${ROUTES.ADMIN}${pathname}`;
}
