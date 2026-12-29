import { NextRequest, NextResponse } from "next/server";

import { adminHostRewritePath } from "@/lib/config/admin-host";
import { updateSession } from "@/lib/supabase/proxy";

/**
 * REAL Next.js middleware (the legacy `proxy.ts` was dead code - it was
 * never wired up, so session refresh + gating silently never ran).
 *
 * Runs on all non-API, non-static routes; see lib/supabase/proxy.ts for
 * the gating rules and lib/config/routes.ts for the route policy.
 *
 * Admin subdomain: on admin.lilywaistline.com, bare paths rewrite to
 * their /admin equivalents (lib/config/admin-host.ts) before the
 * session layer runs, so gating and redirects already see the real
 * admin pathname. Session redirects (login bounces) are returned
 * untouched; only pass-through responses become rewrites, carrying
 * any refreshed auth cookies across.
 */
export async function middleware(request: NextRequest) {
  const rewrittenPath = adminHostRewritePath(
    request.headers.get("host"),
    request.nextUrl.pathname,
  );
  if (!rewrittenPath) {
    return updateSession(request);
  }

  const url = request.nextUrl.clone();
  url.pathname = rewrittenPath;
  const rewrittenRequest = new NextRequest(url, request);
  const sessionResponse = await updateSession(rewrittenRequest);

  const isRedirect =
    sessionResponse.status >= 300 && sessionResponse.status < 400;
  if (isRedirect || sessionResponse.headers.has("location")) {
    return sessionResponse;
  }

  const response = NextResponse.rewrite(url, {
    request: { headers: request.headers },
  });
  for (const cookie of sessionResponse.headers.getSetCookie()) {
    response.headers.append("set-cookie", cookie);
  }
  return response;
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
