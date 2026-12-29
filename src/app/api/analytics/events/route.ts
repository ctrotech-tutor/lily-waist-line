import { NextResponse } from "next/server";

import { sanitizeStorefrontEventInput } from "@/features/observability/policy";
import { recordStorefrontEvent } from "@/features/observability/service";
import { checkStorefrontEventRateLimit } from "@/lib/security/rate-limit";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const USER_LINKED_EVENTS = new Set([
  "fit_finder_completed",
  "add_to_cart",
  "bundle_set_added",
  "checkout_started",
  "order_placed",
  "payment_proof_uploaded",
  "review_submitted",
  "photo_submitted",
]);

async function resolveOptionalUserId(eventType: string): Promise<string | null> {
  if (!USER_LINKED_EVENTS.has(eventType)) return null;
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    return user?.id ?? null;
  } catch {
    return null;
  }
}

/**
 * First-party storefront event intake.
 *
 * Fail-soft by design: invalid payloads return an empty 204, rate-limited
 * sessions return 429, and successful intake returns 204. The shopper
 * flow never waits on or breaks because of analytics.
 */
export async function POST(request: Request) {
  let raw: unknown = null;
  try {
    raw = await request.json();
  } catch {
    return new NextResponse(null, { status: 204 });
  }

  const event = sanitizeStorefrontEventInput(raw);
  if (!event) return new NextResponse(null, { status: 204 });

  const identifier = event.sessionId;
  if (identifier) {
    const limit = await checkStorefrontEventRateLimit(identifier).catch(() => null);
    if (limit && !limit.allowed) {
      return NextResponse.json({ error: "Too many events" }, { status: 429 });
    }
  }

  const userId = await resolveOptionalUserId(event.eventType);
  await recordStorefrontEvent(event, userId);
  return new NextResponse(null, { status: 204 });
}
