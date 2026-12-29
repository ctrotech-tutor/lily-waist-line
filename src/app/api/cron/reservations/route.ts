import { NextResponse, type NextRequest } from "next/server";

import {
  expireUnpaidOrders,
  sweepExpiredReservations,
} from "@/features/inventory/service";
import { serverEnv } from "@/lib/env/server";

/**
 * Expiry sweeps (cron). Point Vercel Cron (or any scheduler) at
 * GET /api/cron/reservations every few minutes with:
 *   Authorization: Bearer <CRON_SECRET>
 * 1. Expired ACTIVE checkout holds become EXPIRED so their units return
 *    to the available pool (holds never moved stock; no restock needed).
 * 2. Unpaid orders past the 24h payment-proof window (with no proof
 *    awaiting review) are cancelled and their stock restocked.
 */
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const secret = serverEnv.CRON_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "Cron not configured" }, { status: 503 });
  }

  const authHeader = request.headers.get("authorization");
  const provided = authHeader?.startsWith("Bearer ")
    ? authHeader.slice("Bearer ".length).trim()
    : request.headers.get("x-cron-secret");

  if (provided !== secret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const expiredHolds = await sweepExpiredReservations();
    const expiredOrders = await expireUnpaidOrders();
    return NextResponse.json({ ok: true, expiredHolds, expiredOrders });
  } catch (error) {
    console.error("[cron:reservations] sweep failed:", error);
    return NextResponse.json({ error: "Sweep failed" }, { status: 500 });
  }
}
