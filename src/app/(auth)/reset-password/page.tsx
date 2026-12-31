import type { Metadata } from "next";
import Link from "next/link";
import { MailWarning } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { ResetPasswordForm } from "@/features/auth/components/reset-password-form";
import { getCurrentUser } from "@/lib/auth";
import { ROUTES } from "@/lib/config/routes";

export const metadata: Metadata = { title: "Choose a new password" };

// Session-aware (recovery session check) - render per-request.
export const dynamic = "force-dynamic";

/**
 * Password reset landing page. The recovery email link routes through
 * /auth/callback first, which exchanges the code for a session - so a
 * user here means "verified recovery session". Without one, the link is
 * missing/expired and we offer a fresh reset request.
 */
export default async function ResetPasswordPage() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <div className="space-y-8">
        <div className="space-y-2 text-center">
          <div className="flex justify-center">
            <span className="flex size-16 items-center justify-center rounded-full bg-rose-900 text-rose-300 ring-4 ring-rose-300/40">
              <MailWarning className="size-7" aria-hidden />
            </span>
          </div>
          <h1 className="font-serif text-4xl tracking-tight text-neutral-950">
            Link <em className="italic text-rose-300">expired</em>
          </h1>
          <p className="text-[0.95rem] leading-relaxed text-neutral-600">
            This password reset link is invalid or has already been used. Request a new one and
            we&apos;ll email you a fresh link. Open it on this device to finish resetting your password.
          </p>
        </div>
        <Link
          href={ROUTES.FORGOT_PASSWORD}
          className={buttonVariants({ size: "lg", className: "w-full" })}
        >
          Request a new reset link
        </Link>
        <p className="text-center text-sm text-neutral-500">
          <Link href={ROUTES.LOGIN} className="font-semibold text-rose-300 underline-offset-4 hover:underline">
            Back to sign in
          </Link>
        </p>
      </div>
    );
  }

  return <ResetPasswordForm />;
}
