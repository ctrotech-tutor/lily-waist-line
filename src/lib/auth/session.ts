import "server-only";

import type { User as SupabaseAuthUser } from "@supabase/supabase-js";

import prisma from "@/lib/db/prisma";

import { deriveFullName, isAuthEmailVerified } from "./policy";
import { syncUserRoleToAuth } from "./sync-role";

/** Columns that make up the public AuthUser projection. */
export const AUTH_USER_SELECT = {
  id: true,
  email: true,
  fullName: true,
  phone: true,
  avatarUrl: true,
  avatarStoragePath: true,
  role: true,
  emailVerified: true,
  isActive: true,
  createdAt: true,
} as const;

type DbAuthUser = {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  avatarUrl: string | null;
  avatarStoragePath: string | null;
  role: "CUSTOMER" | "ADMIN";
  emailVerified: boolean;
  isActive: boolean;
  createdAt: Date;
};

/**
 * Resolve the Prisma profile for a Supabase Auth user, auto-provisioning it
 * on first sight.
 *
 * Why upsert on every resolution: email confirmation and OAuth sign-in both
 * land here, and treating this as the single sync point guarantees no
 * orphaned Auth users (auth row without profile) and no stale profiles.
 * Role is NEVER overwritten by sync - only an admin action changes it,
 * and that action also calls syncUserRoleToAuth().
 *
 * Returns null for soft-deleted profiles.
 */
export async function ensureUserProfile(
  authUser: SupabaseAuthUser,
): Promise<DbAuthUser | null> {
  const email = authUser.email;
  if (!email) return null;

  const emailVerified = isAuthEmailVerified(authUser);

  const profile = (await prisma.user.upsert({
    where: { id: authUser.id },
    update: {
      email,
      emailVerified,
      // A live Auth user reappearing clears a previous soft-delete marker.
      deletedAt: null,
      isActive: true,
    },
    create: {
      id: authUser.id,
      email,
      fullName: deriveFullName(authUser),
      role: "CUSTOMER",
      emailVerified,
    },
    select: { ...AUTH_USER_SELECT, deletedAt: true },
  })) as DbAuthUser & { deletedAt: Date | null };

  if (profile.deletedAt) return null;

  // Keep the storage-RLS role claim aligned with the DB on each sync.
  await syncUserRoleToAuth(profile.id, profile.role).catch(() => undefined);

  const { deletedAt: _deletedAt, ...safeProfile } = profile;
  void _deletedAt;
  return safeProfile;
}

/** Look up an existing profile by id (no provisioning). Soft-deleted → null. */
export async function getProfileById(userId: string): Promise<DbAuthUser | null> {
  const profile = (await prisma.user.findUnique({
    where: { id: userId },
    select: { ...AUTH_USER_SELECT, deletedAt: true },
  })) as (DbAuthUser & { deletedAt: Date | null }) | null;

  if (!profile || profile.deletedAt) return null;
  const { deletedAt: _deletedAt, ...safeProfile } = profile;
  void _deletedAt;
  return safeProfile;
}
