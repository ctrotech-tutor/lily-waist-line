import "server-only";

import { getCurrentUser, type AuthUser } from "@/lib/auth";

/** Current account profile (null when signed out). Pages should prefer requireUser(). */
export async function getAccountProfile(): Promise<AuthUser | null> {
  return getCurrentUser();
}
