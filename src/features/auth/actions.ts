"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { ROUTES } from "@/lib/config/routes";
import { getAppUrl } from "@/lib/config/site";
import { getCurrentUser, sanitizeNextPath } from "@/lib/auth";
import prisma from "@/lib/db/prisma";
import {
  checkEmailResendRateLimit,
  checkLoginRateLimit,
  checkPasswordResetRateLimit,
  checkSignupRateLimit,
  logFailedLogin,
  logSuccessfulLogin,
  resetRateLimit,
} from "@/lib/security";
import { createClient } from "@/lib/supabase/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

import { deviceFromUserAgent, firstNameOf } from "@/features/notifications/escape";
import {
  sendCustomPasswordResetEmail,
  sendCustomVerificationEmail,
  sendLoginAlertEmail,
  sendPasswordResetSuccessEmail,
  sendWelcomeEmail,
} from "@/features/notifications/triggers";

import {
  generateUniqueReferralCode,
  resolveReferrerUserId,
} from "@/features/loyalty/service";

import { syncAuthUserProfile } from "./queries";
import {
  forgotPasswordSchema,
  loginSchema,
  resendVerificationSchema,
  resetPasswordSchema,
  signupSchema,
  type ForgotPasswordInput,
  type LoginInput,
  type ResendVerificationInput,
  type ResetPasswordInput,
  type SignupInput,
} from "./schemas";

export interface AuthActionResult {
  success: boolean;
  error?: string;
  requiresEmailVerification?: boolean;
}

function zodMessage(error: unknown): string | null {
  if (error instanceof Error && "issues" in error) {
    const issues = (error as { issues: Array<{ message: string }> }).issues;
    return issues[0]?.message ?? null;
  }
  return null;
}

function authCallbackUrl(next: string, appUrl: string): string {
  return `${appUrl}${ROUTES.AUTH_CALLBACK}?next=${encodeURIComponent(next)}`;
}

/**
 * Email + password sign-in.
 * - Rate-limited per email (5 / 15 min).
 * - Supabase is configured to block unverified sign-ins; that error maps to
 *   a "verify your email" result instead of a generic failure.
 * - On success the Prisma profile is synced (auto-provisioned if missing).
 */
export async function loginAction(
  input: LoginInput,
): Promise<AuthActionResult> {
  try {
    const { email, password } = loginSchema.parse(input);

    const limit = await checkLoginRateLimit(email);
    if (!limit.allowed) {
      return { success: false, error: "Too many failed attempts. Please try again later." };
    }

    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      logFailedLogin(email, undefined, undefined, error.message);
      if (error.message.includes("Email not confirmed")) {
        return {
          success: false,
          error: "Please verify your email before signing in.",
          requiresEmailVerification: true,
        };
      }
      return { success: false, error: "Invalid email or password." };
    }

    if (data.user) {
      const profile = await syncAuthUserProfile(data.user).catch((syncError) => {
        console.error("[auth] profile sync failed after login:", syncError);
        return null;
      });
      logSuccessfulLogin(data.user.id, email);

      // Login alert (legacy: non-blocking, must never break sign-in).
      try {
        const { headers } = await import("next/headers");
        const userAgent = (await headers()).get("user-agent");
        await sendLoginAlertEmail({
          firstName: firstNameOf(
            profile?.fullName ??
              (data.user.user_metadata?.full_name as string | undefined),
          ),
          email,
          loginTime: new Date().toLocaleString("en-US"),
          device: deviceFromUserAgent(userAgent),
        });
      } catch (alertError) {
        console.error("[auth] login alert failed:", alertError);
      }
    }

    await resetRateLimit(email, "login");
    revalidatePath("/", "layout");
    return { success: true };
  } catch (error) {
    return { success: false, error: zodMessage(error) ?? "An unexpected error occurred. Please try again." };
  }
}

/**
 * Email + password sign-up with rollback.
 *
 * 1. Supabase Auth `signUp` creates the auth user and sends the
 *    confirmation email (mailer_autoconfirm is OFF on the project).
 * 2. The Prisma profile is created with the SAME id.
 * 3. If profile creation fails, the auth user is deleted so we never keep
 *    an orphaned account that can confirm its email but has no profile.
 */
export async function signupAction(
  input: SignupInput,
): Promise<AuthActionResult> {
  try {
    const data = signupSchema.parse(input);
    const appUrl = getAppUrl();

    const limit = await checkSignupRateLimit(data.email);
    if (!limit.allowed) {
      return { success: false, error: "Too many attempts. Please try again later." };
    }

    const supabase = await createClient();
    const { data: signUpData, error } = await supabase.auth.signUp({
      email: data.email,
      password: data.password,
      options: {
        data: {
          first_name: data.firstName,
          last_name: data.lastName,
          full_name: `${data.firstName} ${data.lastName}`,
        },
        emailRedirectTo: authCallbackUrl(ROUTES.ACCOUNT, appUrl),
      },
    });

    if (error) {
      return { success: false, error: "We couldn't create your account. Please try again." };
    }

    const authUser = signUpData.user;

    // Supabase returns an obfuscated user with no identities when the email
    // is already registered (anti-enumeration). Treat it as "exists".
    if (!authUser || (authUser.identities?.length ?? 0) === 0) {
      return {
        success: false,
        error: "If this email is available, a verification email is on its way. Otherwise, please sign in.",
      };
    }

    try {
      const [referralCode, referredByUserId] = await Promise.all([
        generateUniqueReferralCode(),
        resolveReferrerUserId(data.referralCode, authUser.id),
      ]);
      await prisma.user.create({
        data: {
          id: authUser.id,
          email: data.email,
          fullName: `${data.firstName} ${data.lastName}`,
          role: "CUSTOMER",
          emailVerified: false,
          referralCode,
          referredByUserId,
        },
      });
    } catch (profileError) {
      console.error("[auth] profile creation failed; rolling back auth user:", profileError);
      await getSupabaseAdmin()
        .auth.admin.deleteUser(authUser.id)
        .catch((rollbackError) =>
          console.error("[auth] rollback deleteUser failed:", rollbackError),
        );
      return { success: false, error: "We couldn't finish setting up your account. Please try again." };
    }

    // Welcome email (legacy: non-blocking). The confirmation email
    // itself is sent by Supabase Auth (mailer_autoconfirm is OFF).
    await sendWelcomeEmail(data.firstName, data.email);

    revalidatePath(ROUTES.SIGNUP);
    return {
      success: true,
      requiresEmailVerification: true,
      error: undefined,
    };
  } catch (error) {
    return { success: false, error: zodMessage(error) ?? "An unexpected error occurred. Please try again." };
  }
}

/** Sign out everywhere and refresh the layout shell. */
export async function logoutAction(): Promise<AuthActionResult> {
  try {
    const supabase = await createClient();
    await supabase.auth.signOut();
    revalidatePath("/", "layout");
    return { success: true };
  } catch (error) {
    console.error("[auth] logout failed:", error);
    return { success: false, error: "Sign-out failed. Please try again." };
  }
}

/**
 * Password reset request. Always returns the same generic message whether
 * or not the account exists (no enumeration signal). Rate-limited.
 * The email links to /auth/callback?next=/reset-password, which exchanges
 * the recovery code for a session before the form is shown.
 */
export async function forgotPasswordAction(
  input: ForgotPasswordInput,
): Promise<AuthActionResult> {
  const genericMessage =
    "If an account exists for that email, password reset instructions are on their way. Please also check your spam folder.";
  try {
    const { email } = forgotPasswordSchema.parse(input);

    const limit = await checkPasswordResetRateLimit(email);
    if (!limit.allowed) {
      return { success: true, error: genericMessage };
    }

    // Branded reset email via generated recovery link (legacy flow).
    // Only sent when a profile exists; the response stays generic.
    const profile = await prisma.user
      .findUnique({ where: { email }, select: { fullName: true } })
      .catch(() => null);
    if (profile) {
      await sendCustomPasswordResetEmail(firstNameOf(profile.fullName), email);
    }

    revalidatePath(ROUTES.FORGOT_PASSWORD);
    return { success: true, error: genericMessage };
  } catch (error) {
    return { success: false, error: zodMessage(error) ?? genericMessage };
  }
}

/**
 * Set a new password. Requires the recovery session established by
 * /auth/callback (the reset link lands there first).
 */
export async function resetPasswordAction(
  input: ResetPasswordInput,
): Promise<AuthActionResult> {
  try {
    const { password } = resetPasswordSchema.parse(input);

    const supabase = await createClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return {
        success: false,
        error: "This reset link is invalid or has expired. Please request a new one.",
      };
    }

    const { error: updateError } = await supabase.auth.updateUser({ password });
    if (updateError) {
      return { success: false, error: "We couldn't update your password. Please try again." };
    }

    // Recovery implies a verified mailbox - keep the profile in sync,
    // then send the password-changed confirmation (legacy trigger).
    const profile = await syncAuthUserProfile(user).catch(() => null);
    if (user.email) {
      await sendPasswordResetSuccessEmail(
        firstNameOf(
          profile?.fullName ?? (user.user_metadata?.full_name as string | undefined),
        ),
        user.email,
      );
    }

    revalidatePath(ROUTES.RESET_PASSWORD);
    return { success: true };
  } catch (error) {
    return { success: false, error: zodMessage(error) ?? "An unexpected error occurred. Please try again." };
  }
}

/** Resend the signup confirmation email. Generic response (no enumeration). */
export async function resendVerificationAction(
  input: ResendVerificationInput,
): Promise<AuthActionResult> {
  const genericMessage =
    "If an account exists for that email and still needs verification, a new confirmation email is on its way.";
  try {
    const { email } = resendVerificationSchema.parse(input);

    const limit = await checkEmailResendRateLimit(email);
    if (!limit.allowed) {
      return { success: true, error: genericMessage };
    }

    // Branded verification email via generated signup link (legacy
    // flow), only for profiles that still need verification. The
    // response stays generic either way.
    const profile = await prisma.user
      .findUnique({
        where: { email },
        select: { fullName: true, emailVerified: true },
      })
      .catch(() => null);
    if (profile && !profile.emailVerified) {
      await sendCustomVerificationEmail(firstNameOf(profile.fullName), email);
    }

    revalidatePath(ROUTES.VERIFY_EMAIL);
    return { success: true, error: genericMessage };
  } catch (error) {
    return { success: false, error: zodMessage(error) ?? genericMessage };
  }
}

/**
 * Google OAuth via Supabase Auth (single session source - no NextAuth).
 * The Google provider credentials are configured on the Supabase project
 * (Auth → Providers → Google); redirect lands on /auth/callback.
 * `redirect()` throws NEXT_REDIRECT by design - callers must not catch.
 */
export async function googleSignInAction(next?: string): Promise<AuthActionResult> {
  const appUrl = getAppUrl();
  const target = sanitizeNextPath(next, ROUTES.HOME);

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: authCallbackUrl(target, appUrl),
      queryParams: { access_type: "offline", prompt: "consent" },
    },
  });

  if (error || !data.url) {
    console.error("[auth] Google sign-in initiation failed:", error?.message);
    return { success: false, error: "Google sign-in is unavailable right now. Please try email sign-in." };
  }

  redirect(data.url);
}

/**
 * Explicit client-triggered profile sync (used right after the OAuth/email
 * callback if the first guarded page load raced the upsert).
 */
export async function syncCurrentUserAction(): Promise<AuthActionResult> {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return { success: false, error: "No authenticated user found." };
    }
    return { success: true };
  } catch (error) {
    console.error("[auth] syncCurrentUser failed:", error);
    return { success: false, error: "An unexpected error occurred." };
  }
}
