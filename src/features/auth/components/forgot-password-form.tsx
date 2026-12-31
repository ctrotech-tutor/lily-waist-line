"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { Loader2, MailCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ROUTES } from "@/lib/config/routes";

import { forgotPasswordAction } from "../actions";
import { forgotPasswordSchema, type ForgotPasswordInput } from "../schemas";
import { FormAlert, FormField } from "./form-field";

export function ForgotPasswordForm() {
  const [notice, setNotice] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    mode: "onBlur",
  });

  const onSubmit = async (values: ForgotPasswordInput) => {
    setNotice(null);
    setServerError(null);
    const result = await forgotPasswordAction(values);

    if (!result.success) {
      setServerError(result.error ?? "Something went wrong. Please try again.");
      return;
    }
    // The action always returns the same generic message (no enumeration).
    setNotice(
      result.error ??
        "If an account exists for that email, password reset instructions are on their way. Please also check your spam folder.",
    );
  };

  return (
    <div className="space-y-8">
      <div className="space-y-2 text-center">
        <h1 className="font-serif text-3xl tracking-tight text-neutral-950">Reset your password</h1>
        <p className="text-sm text-neutral-500">
          Enter the email tied to your account and we&apos;ll send you a secure reset link.
        </p>
      </div>

      {serverError && <FormAlert tone="error" message={serverError} />}

      {notice ? (
        <div className="space-y-4">
          <FormAlert tone="success" message={notice} />
          <div className="flex flex-col items-center gap-2 text-center">
            <MailCheck className="size-8 text-neutral-300" aria-hidden />
            <p className="text-sm text-neutral-500">
              The link expires soon — open it on this device to choose a new password.
            </p>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
          <FormField id="email" label="Email address" error={errors.email?.message}>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              aria-invalid={!!errors.email}
              {...register("email")}
            />
          </FormField>
          <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="animate-spin" aria-hidden />}
            {isSubmitting ? "Sending…" : "Send reset instructions"}
          </Button>
        </form>
      )}

      <p className="text-center text-sm text-neutral-500">
        Remembered it?{" "}
        <Link href={ROUTES.LOGIN} className="font-medium text-rose-700 underline-offset-4 hover:underline">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
