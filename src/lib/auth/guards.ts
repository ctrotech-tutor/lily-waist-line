import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";

import { ROUTES } from "@/lib/config/routes";
import { createClient } from "@/lib/supabase/server";

import { ensureUserProfile } from "./session";
import type { AuthUser, Role } from "./types";

/**
 * Server-side auth guards. The session is ALWAYS revalidated with
 * supabase.auth.getUser() (never getSession()), and the profile is read
 * from Postgres - the DB is the source of truth for role/status.
 *
 * getCurrentUser is wrapped in React `cache()` so multiple calls within a
 * single request (layout + page + actions) collapse to one auth + DB hit.
 */
export const getCurrentUser = cache(async (): Promise<AuthUser | null> => {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) return null;

    const profile = await ensureUserProfile(user);
    if (!profile || !profile.isActive) return null;

    return profile;
  } catch (error) {
    console.error("[auth] getCurrentUser failed:", error);
    return null;
  }
});

/** Email verification lives on BOTH the Auth user and the profile (synced in ensureUserProfile). */
export async function isEmailVerified(): Promise<boolean> {
  const user = await getCurrentUser();
  return user?.emailVerified === true;
}

export async function isAdmin(): Promise<boolean> {
  const user = await getCurrentUser();
  return user?.role === "ADMIN";
}

/**
 * Require a signed-in, active user. Redirects to /login (with redirectTo)
 * when signed out. Returns the user otherwise. Use in pages/layouts.
 */
export async function requireUser(redirectTo: string = ROUTES.ACCOUNT): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect(`${ROUTES.LOGIN}?redirectTo=${encodeURIComponent(redirectTo)}`);
  }
  return user;
}

/** Require a specific role. Redirects signed-out users to login, wrong-role to ACCESS_DENIED. */
export async function requireRole(role: Role): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect(ROUTES.LOGIN);
  }
  if (user.role !== role) {
    redirect(ROUTES.ACCESS_DENIED);
  }
  return user;
}

/** Require an ADMIN. Redirects signed-out users to login, customers to ACCESS_DENIED. */
export async function requireAdmin(): Promise<AuthUser> {
  return requireRole("ADMIN");
}

/** Require an email-verified user (for checkout/account mutations). */
export async function requireVerifiedUser(): Promise<AuthUser> {
  const user = await requireUser();
  if (!user.emailVerified) {
    redirect(ROUTES.VERIFY_EMAIL);
  }
  return user;
}
