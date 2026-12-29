import { createHmac, timingSafeEqual } from "node:crypto";

import { NextResponse, type NextRequest } from "next/server";
import type { User as SupabaseAuthUser } from "@supabase/supabase-js";

import { syncAuthUserProfile } from "@/features/auth/queries";
import prisma from "@/lib/db/prisma";
import { serverEnv } from "@/lib/env/server";

/**
 * Supabase Auth webhook receiver - keeps public."User" in sync with
 * auth.users independently of user-driven requests (defense in depth:
 * the callback/action sync paths remain the primary mechanism).
 *
 * Configuration (Supabase dashboard → Database Webhooks on auth.users,
 * or Auth Hooks): send JSON POSTs here with either
 *   - `Authorization: Bearer <SUPABASE_AUTH_WEBHOOK_SECRET>`, or
 *   - `x-lily-signature: sha256=<hex HMAC-SHA256(rawBody, secret)>`
 *
 * Payloads accepted:
 *  - Database webhook: { type: "INSERT"|"UPDATE"|"DELETE", table?, record }
 *  - Auth-hook style:  { event: "user.created"|..., user }
 *
 * DELETE soft-deletes the profile (deletedAt + isActive=false) - order
 * history is never destroyed. INSERT/UPDATE upserts + syncs the role claim.
 */

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

function isRequestAuthorized(request: NextRequest, rawBody: string, secret: string): boolean {
  const signature = request.headers.get("x-lily-signature");
  if (signature) {
    const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
    const provided = signature.replace(/^sha256=/, "");
    return safeEqual(provided, expected);
  }

  const authHeader = request.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    return safeEqual(authHeader.slice("Bearer ".length).trim(), secret);
  }

  return false;
}

interface AuthUsersRecord {
  id?: string;
  email?: string | null;
  email_confirmed_at?: string | null;
  raw_user_meta_data?: Record<string, unknown> | null;
  user_metadata?: Record<string, unknown> | null;
  deleted_at?: string | null;
}

interface WebhookPayload {
  type?: string;
  event?: string;
  table?: string;
  record?: AuthUsersRecord;
  user?: AuthUsersRecord;
}

export async function POST(request: NextRequest) {
  const secret = serverEnv.SUPABASE_AUTH_WEBHOOK_SECRET;
  if (!secret) {
    console.error("[webhook:supabase-auth] SUPABASE_AUTH_WEBHOOK_SECRET is not configured");
    return NextResponse.json({ error: "Webhook not configured" }, { status: 503 });
  }

  const rawBody = await request.text();
  if (!isRequestAuthorized(request, rawBody, secret)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let payload: WebhookPayload;
  try {
    payload = JSON.parse(rawBody) as WebhookPayload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const record = payload.record ?? payload.user;
  const userId = record?.id;
  if (!userId) {
    // Not a user event we care about - acknowledge so Supabase doesn't retry.
    return NextResponse.json({ received: true, ignored: true });
  }

  const eventType = (payload.type ?? payload.event ?? "").toUpperCase();
  const isDelete =
    eventType.includes("DELETE") || eventType.includes("DELETED") || Boolean(record?.deleted_at);

  try {
    if (isDelete) {
      await prisma.user
        .update({
          where: { id: userId },
          data: { deletedAt: new Date(), isActive: false },
        })
        .catch(() => undefined); // profile may not exist yet. That's fine.
      return NextResponse.json({ received: true, action: "soft-deleted" });
    }

    if (!record?.email) {
      return NextResponse.json({ received: true, ignored: true });
    }

    // Map the auth.users row onto the shape ensureUserProfile expects.
    const authUser = {
      id: userId,
      email: record.email,
      email_confirmed_at: record.email_confirmed_at ?? null,
      user_metadata: record.user_metadata ?? record.raw_user_meta_data ?? {},
      app_metadata: {},
      aud: "authenticated",
      created_at: new Date().toISOString(),
    } as unknown as SupabaseAuthUser;

    await syncAuthUserProfile(authUser);
    return NextResponse.json({ received: true, action: "synced" });
  } catch (error) {
    console.error("[webhook:supabase-auth] sync failed:", error);
    return NextResponse.json({ error: "Sync failed" }, { status: 500 });
  }
}
