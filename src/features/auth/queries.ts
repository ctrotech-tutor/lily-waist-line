import "server-only";

import type { User as SupabaseAuthUser } from "@supabase/supabase-js";

import {
  ensureUserProfile,
  getCurrentUser,
  getProfileById,
  syncUserRoleToAuth,
  type AuthUser,
} from "@/lib/auth";

/**
 * Auth profile queries/sync used by the callback route, webhook handler
 * and server actions. (getCurrentUser lives in lib/auth/guards; re-exported
 * here so the feature slice is the single import path for auth reads.)
 */
export { getCurrentUser, getProfileById };
export type { AuthUser };

/**
 * Sync a Supabase Auth user into the Prisma profile and mirror the role
 * claim for storage RLS. Idempotent — safe to call on every sign-in,
 * email confirmation, OAuth callback and webhook event.
 */
export async function syncAuthUserProfile(
  authUser: SupabaseAuthUser,
): Promise<AuthUser | null> {
  const profile = await ensureUserProfile(authUser);
  if (profile) {
    await syncUserRoleToAuth(profile.id, profile.role);
  }
  return profile;
}
