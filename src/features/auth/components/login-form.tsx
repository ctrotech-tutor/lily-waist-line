"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ROUTES } from "@/lib/config/routes";
import { sanitizeNextPath } from "@/lib/auth/policy";

import { loginAction } from "../actions";
import { loginSchema, type LoginInput } from "../schemas";
import { FormAlert, FormField } from "./form-field";
import { GoogleSignInButton } from "./google-signin-button";
import { PasswordInput } from "./password-input";

interface LoginFormProps {
  redirectTo?: string;
  /** Error surfaced by /auth/callback (e.g. expired OAuth/email link). */
  initialError?: string;
}

export function LoginForm({ redirectTo, initialError }: LoginFormProps) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(initialError ?? null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    mode: "onBlur",
  });

  const onSubmit = async (values: LoginInput) => {
    setServerError(null);
    const result = await loginAction(values);

    if (!result.success) {
      if (result.requiresEmailVerification) {
        router.push(`${ROUTES.VERIFY_EMAIL}?email=${encodeURIComponent(values.email)}`);
        return;
      }
      setServerError(result.error ?? "Invalid email or password.");
      return;
    }

    router.push(sanitizeNextPath(redirectTo, ROUTES.ACCOUNT));
    router.refresh();
  };

  return (
    <div className="space-y-8">
      <div className="space-y-3 text-center">
        <h1 className="font-serif text-4xl tracking-tight text-neutral-950">
          Welcome <em className="italic text-rose-800">back</em>
        </h1>
        <p className="text-[0.95rem] leading-relaxed text-neutral-600">
          Sign in to your Lily Waist Line account to continue.
        </p>
      </div>

      {serverError && <FormAlert tone="error" message={serverError} />}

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

        <FormField id="password" label="Password" error={errors.password?.message}>
          <PasswordInput
            id="password"
            placeholder="Your password"
            aria-invalid={!!errors.password}
            {...register("password")}
          />
        </FormField>

        <div className="flex justify-end">
          <Link
            href={ROUTES.FORGOT_PASSWORD}
            className="text-sm font-semibold text-rose-800 underline-offset-4 hover:underline"
          >
            Forgot your password?
          </Link>
        </div>

        <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="animate-spin" aria-hidden />}
          {isSubmitting ? "Signing in…" : "Sign in"}
        </Button>
      </form>

      <div className="flex items-center gap-4" aria-hidden>
        <span aria-hidden className="h-px flex-1 bg-rose-100" />
        <span className="text-[0.65rem] font-bold uppercase tracking-[0.24em] text-rose-700">or</span>
        <span aria-hidden className="h-px flex-1 bg-rose-100" />
      </div>

      <GoogleSignInButton redirectTo={redirectTo} />

      <p className="text-center text-sm text-neutral-500">
        New to Lily Waist Line?{" "}
        <Link
          href={ROUTES.SIGNUP}
          className="font-semibold text-rose-800 underline-offset-4 hover:underline"
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}
