/**
 * Account deletion safety policy (pure, unit-tested).
 *
 * Fails closed: self-service deletion stays unavailable until Auth-user
 * deletion + order-retention rules are coordinated (Phase 7 admin tooling
 * will own destructive account ops, with audit). Ported from legacy
 * lib/services/account/deletion-policy.ts with identical semantics.
 */
export type AccountDeletionResult =
  | { success: false; error: "Unauthorized" }
  | { success: false; error: string };

export function getAccountDeletionResult(isAuthenticated: boolean): AccountDeletionResult {
  if (!isAuthenticated) {
    return { success: false, error: "Unauthorized" };
  }

  return {
    success: false,
    error:
      "Self-service account deletion is temporarily unavailable. Please contact support to request deletion; no account data was removed.",
  };
}
