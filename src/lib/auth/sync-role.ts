import "server-only";

import { getSupabaseAdmin } from "@/lib/supabase/admin";

import type { Role } from "./types";

/**
 * Mirror the DB role into Supabase `app_metadata.role`.
 * Storage RLS policies (is_current_storage_admin) read this claim, so it
 * must stay in sync whenever a user's role changes. app_metadata can only
 * be written with the service-role key.
 */
export async function syncUserRoleToAuth(userId: string, role: Role): Promise<void> {
  const { error } = await getSupabaseAdmin().auth.admin.updateUserById(userId, {
    app_metadata: { role },
  });
  if (error) {
    console.error(
      `[sync-role] failed to sync role for user ${userId}: ${error.message}`,
    );
  }
}
