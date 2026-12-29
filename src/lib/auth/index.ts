export type { AuthUser, Role } from "./types";
export {
  deriveFullName,
  isAuthEmailVerified,
  sanitizeNextPath,
  type AuthUserLike,
} from "./policy";
export { ensureUserProfile, getProfileById, AUTH_USER_SELECT } from "./session";
export {
  getCurrentUser,
  isAdmin,
  isEmailVerified,
  requireAdmin,
  requireRole,
  requireUser,
  requireVerifiedUser,
} from "./guards";
export { syncUserRoleToAuth } from "./sync-role";
