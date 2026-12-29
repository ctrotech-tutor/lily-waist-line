/**
 * Small pure helpers for email rendering (unit-tested).
 * Legacy templates interpolate values directly into HTML, so
 * user-derived strings are escaped at the trigger layer before
 * being passed in.
 */

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** "Amina Okafor" → "Amina"; blank names fall back to "there". */
export function firstNameOf(fullName: string | null | undefined): string {
  const first = fullName?.trim().split(/\s+/)[0];
  return first || "there";
}

/** Coarse device label from a User-Agent string for login alerts. */
export function deviceFromUserAgent(userAgent: string | null | undefined): string | undefined {
  if (!userAgent) return undefined;
  const ua = userAgent.toLowerCase();
  const browser = ua.includes("edg/")
    ? "Edge"
    : ua.includes("chrome")
      ? "Chrome"
      : ua.includes("firefox")
        ? "Firefox"
        : ua.includes("safari")
          ? "Safari"
          : undefined;
  const os = ua.includes("windows")
    ? "Windows"
    : ua.includes("macintosh") || ua.includes("mac os")
      ? "macOS"
      : ua.includes("android")
        ? "Android"
        : ua.includes("iphone") || ua.includes("ipad")
          ? "iOS"
          : ua.includes("linux")
        ? "Linux"
        : undefined;
  const label = [browser, os].filter(Boolean).join(" on ");
  return label || undefined;
}
