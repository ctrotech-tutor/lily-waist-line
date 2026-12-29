/**
 * Auth domain types shared across lib + features.
 * `Role` mirrors the Prisma enum; `AuthUser` is the safe profile projection
 * returned by getCurrentUser() (never the raw Supabase user object).
 */
export type Role = "CUSTOMER" | "ADMIN";

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  avatarUrl: string | null;
  avatarStoragePath: string | null;
  role: Role;
  emailVerified: boolean;
  isActive: boolean;
  createdAt: Date;
}
