import { createBrowserClient } from "@supabase/ssr";

import { clientEnv } from "@/lib/env/client";

/**
 * Browser Supabase client (singleton). Uses the anon key — all real
 * authorization happens server-side; RLS on app tables is REVOKED for
 * anon/authenticated, so the Data API exposes nothing.
 */
export const supabase = createBrowserClient(
  clientEnv.NEXT_PUBLIC_SUPABASE_URL,
  clientEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY,
);
