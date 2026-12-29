import "server-only";

import { cookies } from "next/headers";
import type { User as SupabaseAuthUser } from "@supabase/supabase-js";

import {
  ensureUserReferralCode,
  generateUniqueReferralCode,
  resolveReferrerUserId,
} from "@/features/loyalty/service";
import { REFERRAL_COOKIE_NAME } from "@/features/loyalty/policy";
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

  const existingReferral = (await prisma.user.findUnique({
    where: { id: authUser.id },
    select: { referralCode: true, referredByUserId: true },
  })) as { referralCode: string | null; referredByUserId: string | null } | null;
  const isNewProfile = !existingReferral;

  let pendingReferralCode: string | null = null;
  if (isNewProfile) {
    try {
      pendingReferralCode = (await cookies()).get(REFERRAL_COOKIE_NAME)?.value ?? null;
    } catch {
      pendingReferralCode = null;
    }
  }
  const referredByUserId = isNewProfile
    ? await resolveReferrerUserId(pendingReferralCode, authUser.id).catch(() => null)
    : (existingReferral?.referredByUserId ?? null);
  const referralCode =
    existingReferral?.referralCode ??
    (await generateUniqueReferralCode().catch(() => null));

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
      referralCode,
      referredByUserId,
    },
    select: {
      ...AUTH_USER_SELECT,
      deletedAt: true,
      referralCode: true,
      referredByUserId: true,
    },
  })) as DbAuthUser & {
    deletedAt: Date | null;
    referralCode: string | null;
    referredByUserId: string | null;
  };

  if (profile.deletedAt) return null;

  // Accounts created before Tier 3 get a code on their next sign-in.
  if (!profile.referralCode) {
    await ensureUserReferralCode(profile.id, profile.referralCode).catch((error) => {
      console.error("[auth] referral code backfill failed:", error);
      return null;
    });
  }

  // Keep the storage-RLS role claim aligned with the DB on each sync.
  await syncUserRoleToAuth(profile.id, profile.role).catch(() => undefined);

  const {
    deletedAt: _deletedAt,
    referralCode: _referralCode,
    referredByUserId: _referredByUserId,
    ...safeProfile
  } = profile;
  void _deletedAt;
  void _referralCode;
  void _referredByUserId;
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
