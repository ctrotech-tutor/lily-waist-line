import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { serverEnv } from "@/lib/env/server";

let cachedAdminClient: SupabaseClient | undefined;

/**
 * Service-role Supabase client (bypasses RLS). SERVER ONLY — never import
 * from client code. Used for: storage signed URLs, admin user management
 * (signup rollback, role sync), and webhook-driven profile sync.
 *
 * Lazily constructed so importing this module never throws during builds
 * where env validation is skipped.
 */
export function getSupabaseAdmin(): SupabaseClient {
  if (!cachedAdminClient) {
    cachedAdminClient = createClient(
      serverEnv.NEXT_PUBLIC_SUPABASE_URL,
      serverEnv.SUPABASE_SERVICE_ROLE_KEY,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      },
    );
  }
  return cachedAdminClient;
}
