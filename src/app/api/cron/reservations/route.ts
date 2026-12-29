import { NextResponse, type NextRequest } from "next/server";

import {
  expireUnpaidOrders,
  sendBackInStockAlerts,
  sendCartReminders,
  sendPaymentReminders,
  sweepExpiredReservations,
} from "@/features/inventory/service";
import { runLifecycleSweeps } from "@/features/lifecycle/service";
import { serverEnv } from "@/lib/env/server";

/**
 * Expiry sweeps (cron). Point Vercel Cron (or any scheduler) at
 * GET /api/cron/reservations every few minutes with:
 *   Authorization: Bearer <CRON_SECRET>
 * 1. Expired ACTIVE checkout holds become EXPIRED so their units return
 *    to the available pool (holds never moved stock; no restock needed).
 * 2. Unpaid orders past the 24h payment-proof window (with no proof
 *    awaiting review) are cancelled and their stock restocked.
 * 3. Payment reminders for unpaid orders at 6h (EARLY) and 20h (FINAL),
 *    sent before the expiry sweep so the final reminder lands in time.
 * 4. Lifecycle prompts: post-delivery review/photo prompts and dormant
 *    customer loyalty reminders. These are best-effort and idempotent.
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
    // Best effort: a reminder failure must never block the expiry sweeps.
    const remindersSent = await sendPaymentReminders().catch((error) => {
      console.error("[cron:reservations] payment reminders failed:", error);
      return 0;
    });
    const backInStockSent = await sendBackInStockAlerts().catch((error) => {
      console.error("[cron:reservations] back-in-stock alerts failed:", error);
      return 0;
    });
    const cartRemindersSent = await sendCartReminders().catch((error) => {
      console.error("[cron:reservations] cart reminders failed:", error);
      return 0;
    });
    const lifecycle = await runLifecycleSweeps().catch((error) => {
      console.error("[cron:reservations] lifecycle sweeps failed:", error);
      return { postDeliveryPromptsSent: 0, loyaltyRemindersSent: 0 };
    });
    const expiredHolds = await sweepExpiredReservations();
    const expiredOrders = await expireUnpaidOrders();
    return NextResponse.json({
      ok: true,
      expiredHolds,
      expiredOrders,
      remindersSent,
      backInStockSent,
      cartRemindersSent,
      postDeliveryPromptsSent: lifecycle.postDeliveryPromptsSent,
      loyaltyRemindersSent: lifecycle.loyaltyRemindersSent,
    });
  } catch (error) {
    console.error("[cron:reservations] sweep failed:", error);
    return NextResponse.json({ error: "Sweep failed" }, { status: 500 });
  }
}
