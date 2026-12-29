import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";

import { ROUTES } from "@/lib/config/routes";
import { sanitizeNextPath } from "@/lib/auth";
import { syncAuthUserProfile } from "@/features/auth/queries";
import { createClient } from "@/lib/supabase/server";

/**
 * OAuth + email-link callback.
 *
 * Lands here from: Google OAuth, signup confirmation emails, password
 * reset emails, and email-change confirmations. Responsibilities:
 * 1. Exchange the `?code=` (PKCE) or verify `?token_hash=&type=` for a
 *    session (cookies are set on the response via the SSR client).
 * 2. Sync the Prisma profile (auto-provision on first sign-in).
 * 3. Redirect to the sanitized `next` path, or /verify-email when the
 *    mailbox still isn't confirmed.
 */
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;
  const next = sanitizeNextPath(url.searchParams.get("next"), ROUTES.ACCOUNT);
  const errorDescription =
    url.searchParams.get("error_description") ?? url.searchParams.get("error");

  const fail = (message: string) =>
    NextResponse.redirect(
      new URL(`${ROUTES.LOGIN}?error=${encodeURIComponent(message)}`, url.origin),
    );

  if (errorDescription) {
    return fail("That sign-in link didn't work. Please try again.");
  }

  const supabase = await createClient();

  let emailConfirmed = false;

  if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error || !data.user) {
      console.error("[auth/callback] code exchange failed:", error?.message);
      return fail("That sign-in link is invalid or has expired. Please sign in again.");
    }
    emailConfirmed = Boolean(data.user.email_confirmed_at);
    // Sync with the full auth user (metadata available here).
    await syncAuthUserProfile(data.user).catch((syncError) =>
      console.error("[auth/callback] profile sync failed:", syncError),
    );
  } else if (tokenHash && type) {
    const { data, error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    if (error || !data.user) {
      console.error("[auth/callback] OTP verification failed:", error?.message);
      return fail("That link is invalid or has expired. Please request a new one.");
    }
    emailConfirmed = Boolean(data.user.email_confirmed_at);
    await syncAuthUserProfile(data.user).catch((syncError) =>
      console.error("[auth/callback] profile sync failed:", syncError),
    );
  } else {
    return fail("Missing authentication parameters. Please sign in again.");
  }

  const destination = emailConfirmed ? next : ROUTES.VERIFY_EMAIL;
  return NextResponse.redirect(new URL(destination, url.origin));
}
