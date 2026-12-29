import "server-only";

import { requireAdmin } from "@/lib/auth";

/**
 * Admin page/layout guard. Full admin feature (dashboard, products,
 * orders, settings) lands in Phase 7 - this helper is the single gate
 * those pages will use. Server actions must additionally use
 * withAdminAction() from lib/security.
 */
export async function requireAdminPage() {
  return requireAdmin();
}
