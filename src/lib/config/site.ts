/**
 * Site-level constants. Safe to import from client and server code.
 */
export const SITE = {
  name: "Lily Waist Line",
  domain: "lilywaistline.com",
  /** Apex + www are both pointed at the app; cookies are scoped to the apex parent. */
  cookieDomain: ".lilywaistline.com",
  productionUrl: "https://www.lilywaistline.com",
  devUrl: "http://localhost:4000",
} as const;

/**
 * Resolve the canonical public app URL (used for OAuth/email redirect targets).
 * Order: browser origin → NEXT_PUBLIC_APP_URL → Vercel preview URL → env default.
 */
export function getAppUrl(): string {
  if (typeof window !== "undefined") {
    return window.location.origin;
  }
  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL;
  }
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }
  return process.env.NODE_ENV === "production" ? SITE.productionUrl : SITE.devUrl;
}
