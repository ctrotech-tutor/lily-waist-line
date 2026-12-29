import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import {
  isGuestOnlyRoute,
  isProtectedRoute,
  ROUTES,
} from "@/lib/config/routes";

/**
 * Edge session maintenance + route gating.
 *
 * Called from src/middleware.ts on every matched request. Responsibilities:
 * 1. Refresh the Supabase Auth session (getUser() revalidates + rotates
 *    tokens and writes fresh cookies onto the response).
 * 2. Enforce route access:
 *    - protected + signed-out        → /login?redirectTo=<path>
 *    - protected + unverified email  → /verify-email
 *    - guest-only + signed-in        → verified ? / : /verify-email
 *    Role checks (ADMIN) need the DB, so they happen in layouts/actions -
 *    the edge only knows "authenticated + verified".
 */
const SKIP_PREFIXES = [
  "/_next/",
  "/api/", // route handlers manage their own auth (webhooks verify secrets)
  "/static/",
  "/images/",
  "/fonts/",
  ROUTES.AUTH_CALLBACK, // exchanges the OAuth/email code itself
] as const;

export async function updateSession(request: NextRequest): Promise<NextResponse> {
  const { pathname } = request.nextUrl;

  if (
    SKIP_PREFIXES.some((prefix) => pathname.startsWith(prefix)) ||
    pathname === "/favicon.ico" ||
    pathname === "/sw.js" ||
    pathname === "/logo.png" || pathname === "/logo-gold.png" ||
    pathname === "/logo.svg" ||
    pathname === "/og-img.png"
  ) {
    return NextResponse.next();
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => {
            request.cookies.set(name, value);
          });
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options);
          });
        },
      },
    },
  );

  // IMPORTANT: always call getUser() - this is what refreshes the session.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isAuthenticated = !!user;
  const isEmailVerified = !!user?.email_confirmed_at;

  const redirectTo = (path: string, searchOrigin?: string) => {
    const url = request.nextUrl.clone();
    url.pathname = path;
    url.search = "";
    if (searchOrigin) {
      url.searchParams.set("redirectTo", searchOrigin);
    }
    return NextResponse.redirect(url);
  };

  // 1) Signed-in users shouldn't see guest-only pages.
  if (isGuestOnlyRoute(pathname) && isAuthenticated) {
    return redirectTo(isEmailVerified ? ROUTES.HOME : ROUTES.VERIFY_EMAIL);
  }

  // 2) Protected pages require a session.
  if (isProtectedRoute(pathname) && !isAuthenticated) {
    return redirectTo(ROUTES.LOGIN, pathname);
  }

  // 3) Protected pages require a verified email.
  if (isProtectedRoute(pathname) && isAuthenticated && !isEmailVerified) {
    return redirectTo(ROUTES.VERIFY_EMAIL);
  }

  // Public routes (and everything else) pass through with refreshed cookies.
  return response;
}
