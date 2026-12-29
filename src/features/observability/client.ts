"use client";

import {
  sanitizeSessionId,
  sanitizeStorefrontEventInput,
  type StorefrontEventInput,
} from "./policy";

const SESSION_STORAGE_KEY = "lily-waist-line:analytics-session";

function createSessionId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `session-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 14)}`;
}

export function getAnalyticsSessionId(): string | null {
  if (typeof window === "undefined") return null;

  try {
    const existing = sanitizeSessionId(window.sessionStorage.getItem(SESSION_STORAGE_KEY));
    if (existing) return existing;
    const created = createSessionId();
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, created);
    return created;
  } catch {
    return sanitizeSessionId(createSessionId());
  }
}

/**
 * Best-effort first-party event sender. It never throws and never blocks
 * the shopper flow. Only allowlisted event fields are accepted by the API.
 */
export function trackStorefrontEvent(input: Omit<StorefrontEventInput, "sessionId"> & { sessionId?: string | null }): void {
  if (typeof window === "undefined") return;

  try {
    const payload = sanitizeStorefrontEventInput({
      ...input,
      path: input.path ?? window.location.pathname,
      sessionId: input.sessionId ?? getAnalyticsSessionId(),
    });
    if (!payload) return;

    void fetch("/api/analytics/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      credentials: "same-origin",
      keepalive: true,
    }).catch(() => undefined);
  } catch {
    // Analytics must never affect checkout or browsing.
  }
}
