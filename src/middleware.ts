import { type NextRequest } from "next/server";

import { updateSession } from "@/lib/supabase/proxy";

/**
 * REAL Next.js middleware (the legacy `proxy.ts` was dead code - it was
 * never wired up, so session refresh + gating silently never ran).
 *
 * Runs on all non-API, non-static routes; see lib/supabase/proxy.ts for
 * the gating rules and lib/config/routes.ts for the route policy.
 */
export async function middleware(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static, _next/image (build assets)
     * - api/* (route handlers authenticate themselves)
     * - favicon.ico and other static files with extensions
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|woff2?)$).*)",
  ],
};
