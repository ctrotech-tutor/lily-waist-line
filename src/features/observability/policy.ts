export const STOREFRONT_EVENT_TYPES = [
  "page_view",
  "product_view",
  "fit_finder_started",
  "fit_finder_completed",
  "fit_result_view",
  "add_to_cart",
  "bundle_set_added",
  "checkout_started",
  "checkout_view",
  "order_placed",
  "payment_proof_uploaded",
  "review_submitted",
  "photo_submitted",
  "referral_landing_view",
  "loyalty_view",
] as const;

export type StorefrontEventType = (typeof STOREFRONT_EVENT_TYPES)[number];

export const FUNNEL_EVENT_ORDER: StorefrontEventType[] = [
  "page_view",
  "product_view",
  "fit_finder_started",
  "fit_finder_completed",
  "fit_result_view",
  "add_to_cart",
  "bundle_set_added",
  "checkout_started",
  "checkout_view",
  "order_placed",
  "payment_proof_uploaded",
  "review_submitted",
  "photo_submitted",
];

export type StorefrontEventMetadata = Record<string, string | number | boolean>;

export interface StorefrontEventInput {
  eventType: StorefrontEventType;
  path?: string | null;
  productId?: string | null;
  variantId?: string | null;
  sessionId?: string | null;
  metadata?: StorefrontEventMetadata;
}

export interface SanitizedStorefrontEvent extends StorefrontEventInput {
  path: string | null;
  productId: string | null;
  variantId: string | null;
  sessionId: string | null;
  metadata: StorefrontEventMetadata;
}

const EVENT_TYPE_SET = new Set<string>(STOREFRONT_EVENT_TYPES);

const ALLOWED_METADATA_KEYS = new Set([
  "step",
  "goal",
  "experience",
  "feel",
  "hasWaist",
  "hasSize",
  "hasReferralCode",
  "quantity",
  "capped",
  "bundleId",
  "selectedCount",
  "partnerCount",
  "paymentMethod",
  "orderId",
  "totalCents",
  "rating",
  "edited",
  "source",
]);

const ID_PATTERN = /^[A-Za-z0-9_-]+$/;
const SESSION_PATTERN = /^[A-Za-z0-9_-]{8,80}$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function sanitizeEventId(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 80 || !ID_PATTERN.test(trimmed)) return null;
  return trimmed;
}

export function sanitizeSessionId(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return SESSION_PATTERN.test(trimmed) ? trimmed : null;
}

export function sanitizeEventPath(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.includes("://") || /[\u0000-\u001f\u007f]/.test(trimmed)) return null;

  const pathname = trimmed.split(/[?#]/)[0] ?? "";
  if (!pathname.startsWith("/")) return null;

  const normalized = pathname.replace(/\/{2,}/g, "/");
  return normalized.length > 160 ? normalized.slice(0, 160) : normalized;
}

export function sanitizeEventMetadata(value: unknown): StorefrontEventMetadata {
  if (!isRecord(value)) return {};

  const output: StorefrontEventMetadata = {};
  for (const [rawKey, rawValue] of Object.entries(value)) {
    if (!ALLOWED_METADATA_KEYS.has(rawKey)) continue;
    if (typeof rawValue === "string") {
      const cleaned = rawValue.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 80);
      if (cleaned) output[rawKey] = cleaned;
    } else if (typeof rawValue === "number" && Number.isFinite(rawValue)) {
      output[rawKey] = Math.round(rawValue * 100) / 100;
    } else if (typeof rawValue === "boolean") {
      output[rawKey] = rawValue;
    }
    if (Object.keys(output).length >= 12) break;
  }
  return output;
}

export function sanitizeStorefrontEventInput(raw: unknown): SanitizedStorefrontEvent | null {
  if (!isRecord(raw)) return null;
  if (typeof raw.eventType !== "string" || !EVENT_TYPE_SET.has(raw.eventType)) return null;

  const sessionId = raw.sessionId === undefined ? null : sanitizeSessionId(raw.sessionId);
  if (raw.sessionId !== undefined && sessionId === null) return null;

  return {
    eventType: raw.eventType as StorefrontEventType,
    path: sanitizeEventPath(raw.path),
    productId: sanitizeEventId(raw.productId),
    variantId: sanitizeEventId(raw.variantId),
    sessionId,
    metadata: sanitizeEventMetadata(raw.metadata),
  };
}

const IGNORED_PREFIXES = ["/admin", "/api", "/login", "/forgot-password", "/reset-password", "/verify-email", "/auth"] as const;

function isIgnoredPath(pathname: string): boolean {
  return IGNORED_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

/**
 * Derives the public page event for a route. Query values are never copied
 * into the stored path. Referral codes are represented only as a boolean.
 */
export function derivePageEvent(pathname: string, search: string): StorefrontEventInput | null {
  const path = sanitizeEventPath(pathname);
  if (!path || isIgnoredPath(path)) return null;

  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  const productMatch = path.match(/^\/product\/([^/]+)\/([^/]+)$/);
  if (productMatch) {
    let productId: string | null = null;
    try {
      productId = sanitizeEventId(decodeURIComponent(productMatch[1]));
    } catch {
      productId = sanitizeEventId(productMatch[1]);
    }
    return {
      eventType: "product_view",
      path,
      productId,
      metadata: { source: "product_page" },
    };
  }

  if (path === "/fit-finder") {
    const goal = params.get("goal");
    if (goal) {
      const allowedGoals = new Set(["postpartum", "everyday", "sculpt"]);
      return {
        eventType: "fit_result_view",
        path,
        metadata: {
          source: "fit_finder",
          ...(allowedGoals.has(goal) ? { goal } : {}),
          hasWaist: params.has("waist"),
          hasSize: params.has("size"),
        },
      };
    }
    return { eventType: "page_view", path, metadata: { source: "fit_finder" } };
  }

  if (path === "/signup" && params.get("ref")?.trim()) {
    return {
      eventType: "referral_landing_view",
      path,
      metadata: { source: "referral", hasReferralCode: true },
    };
  }

  if (path === "/checkout") {
    return { eventType: "checkout_view", path, metadata: { source: "checkout" } };
  }

  if (path === "/account/loyalty") {
    return { eventType: "loyalty_view", path, metadata: { source: "loyalty" } };
  }

  const publicPrefixes = [
    "/",
    "/shop",
    "/collections",
    "/journal",
    "/gallery",
    "/cart",
    "/about",
    "/contact",
    "/shipping",
    "/returns",
    "/size-guide",
    "/faq",
    "/privacy",
    "/terms",
    "/signup",
    "/account",
    "/orders",
    "/order",
    "/wishlist",
    "/addresses",
  ];
  const isPublic = publicPrefixes.some(
    (prefix) => path === prefix || (prefix !== "/" && path.startsWith(`${prefix}/`)),
  );
  if (!isPublic) return null;

  return {
    eventType: "page_view",
    path,
    metadata: { source: path === "/cart" ? "cart" : "storefront" },
  };
}
