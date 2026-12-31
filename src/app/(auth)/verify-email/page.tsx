import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { MailCheck } from "lucide-react";

import { ResendVerificationForm } from "@/features/auth/components/resend-verification-form";
import { getCurrentUser } from "@/lib/auth";
import { ROUTES } from "@/lib/config/routes";

export const metadata: Metadata = { title: "Verify your email — Lily Waist Line" };

// Session-aware (verified users bounce to /account) — render per-request.
export const dynamic = "force-dynamic";

interface VerifyEmailPageProps {
  searchParams: Promise<{ email?: string }>;
}

/**
 * Post-signup / unverified-session landing page.
 * - Already-verified signed-in users bounce to their account.
 * - Otherwise: instructions + resend form (email prefilled from ?email=
 *   or the signed-in unverified profile).
 */
export default async function VerifyEmailPage({ searchParams }: VerifyEmailPageProps) {
  const { email } = await searchParams;

  const user = await getCurrentUser();
  if (user?.emailVerified) {
    redirect(ROUTES.ACCOUNT);
  }

  const knownEmail = email ?? user?.email;

  return (
    <div className="space-y-8">
      <div className="space-y-3 text-center">
        <div className="flex justify-center">
          <span className="flex size-14 items-center justify-center rounded-full bg-rose-50 text-rose-700">
            <MailCheck className="size-7" aria-hidden />
          </span>
        </div>
        <h1 className="font-serif text-3xl tracking-tight text-neutral-950">Check your inbox</h1>
        <p className="text-sm leading-relaxed text-neutral-500">
          {knownEmail ? (
            <>
              We sent a confirmation link to{" "}
              <span className="font-medium text-neutral-900">{knownEmail}</span>. Click it to
              verify your account — you&apos;ll need to verify before shopping.
            </>
          ) : (
            <>
              We sent you a confirmation link. Click it to verify your account — you&apos;ll need
              to verify before shopping.
            </>
          )}
        </p>
        <p className="text-xs text-neutral-400">
          Can&apos;t find it? Check spam/promotions, then resend below.
        </p>
      </div>

      <ResendVerificationForm defaultEmail={knownEmail} />

      <p className="text-center text-sm text-neutral-500">
        Finished verifying?{" "}
        <Link href={ROUTES.LOGIN} className="font-medium text-rose-700 underline-offset-4 hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
