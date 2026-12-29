import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { SITE } from "@/lib/config/site";
import { serverEnv } from "@/lib/env/server";

const isProduction = process.env.NODE_ENV === "production";

/**
 * Cookie options for the Supabase session.
 * In production the cookie is scoped to `.lilywaistline.com` so it is shared
 * between apex and www; in development it is host-only.
 * Note: `secure` is intentionally NOT forced here - Supabase sets the flags
 * it needs, and forcing `secure` locally breaks http://localhost sessions.
 */
const defaultCookieOptions = isProduction
  ? { domain: SITE.cookieDomain, path: "/", sameSite: "lax" as const }
  : { path: "/" };

/**
 * Per-request Supabase client for Server Components, Server Actions and
 * Route Handlers. Always call `auth.getUser()` (never `getSession()`) when
 * the result drives an authorization decision - getUser revalidates the
 * token against the Auth server.
 */
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    serverEnv.NEXT_PUBLIC_SUPABASE_URL,
    serverEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, {
              ...defaultCookieOptions,
              ...options,
            });
          });
        },
      },
    },
  );
}

export type ServerSupabaseClient = Awaited<ReturnType<typeof createClient>>;
