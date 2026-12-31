import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { MailCheck } from "lucide-react";

import { ResendVerificationForm } from "@/features/auth/components/resend-verification-form";
import { getCurrentUser } from "@/lib/auth";
import { ROUTES } from "@/lib/config/routes";

export const metadata: Metadata = { title: "Verify your email" };

// Session-aware (verified users bounce to /account) - render per-request.
export const dynamic = "force-dynamic";

interface VerifyEmailPageProps {
  searchParams: Promise<{ email?: string }>;
}

const VERIFY_STEPS = [
  { step: "1", text: "Open the confirmation email in your inbox." },
  { step: "2", text: "Tap the confirmation link to verify your account." },
  { step: "3", text: "Sign in, and your fit journey begins." },
] as const;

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
      <div className="space-y-4 text-center">
        <div className="flex justify-center">
          <span className="flex size-16 items-center justify-center rounded-full bg-rose-900 text-rose-300 ring-4 ring-rose-300/40">
            <MailCheck className="size-7" aria-hidden />
          </span>
        </div>
        <h1 className="font-serif text-4xl tracking-tight text-neutral-950">
          Check your <em className="italic text-rose-300">inbox</em>
        </h1>
        <p className="text-[0.95rem] leading-relaxed text-neutral-600">
          {knownEmail ? (
            <>
              We sent a confirmation link to{" "}
              <span className="font-semibold text-rose-950">{knownEmail}</span>. Click it to
              verify your account. You&apos;ll need to do that before you can shop.
            </>
          ) : (
            <>
              We sent you a confirmation link. Click it to verify your account. You&apos;ll need
              to verify before shopping.
            </>
          )}
        </p>
      </div>

      <ol className="space-y-2.5 rounded-[1.5rem] border border-rose-800 bg-neutral-100/80 p-5 shadow-card backdrop-blur">
        {VERIFY_STEPS.map((item) => (
          <li key={item.step} className="flex items-center gap-3.5 text-sm text-neutral-700">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-gold-soft/70 font-serif text-base font-semibold italic text-neutral-900">
              {item.step}
            </span>
            {item.text}
          </li>
        ))}
      </ol>

      <ResendVerificationForm defaultEmail={knownEmail} />

      <p className="text-center text-xs leading-relaxed text-neutral-500">
        Can&apos;t find it? Check spam or promotions, then resend above.
      </p>

      <p className="text-center text-sm text-neutral-500">
        Finished verifying?{" "}
        <Link href={ROUTES.LOGIN} className="font-semibold text-rose-300 underline-offset-4 hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
