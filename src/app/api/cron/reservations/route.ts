import { NextResponse, type NextRequest } from "next/server";

import {
  expireUnpaidOrders,
  sweepExpiredReservations,
} from "@/features/inventory/service";
import { serverEnv } from "@/lib/env/server";

/**
 * Reservation expiry sweep (cron). Point Vercel Cron (or any scheduler) at
 * GET /api/cron/reservations every few minutes with:
 *   Authorization: Bearer <CRON_SECRET>
 * Expired ACTIVE checkout holds become EXPIRED so their units return to
 * the available pool. Holds never moved stock, so no restock is needed.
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
    const expired = await sweepExpiredReservations();
    return NextResponse.json({ ok: true, expired });
  } catch (error) {
    console.error("[cron:reservations] sweep failed:", error);
    return NextResponse.json({ error: "Sweep failed" }, { status: 500 });
  }
}
