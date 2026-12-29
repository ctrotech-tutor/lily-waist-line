"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ROUTES } from "@/lib/config/routes";

import { REFERRAL_COOKIE_NAME } from "@/features/loyalty/policy";

import { signupAction } from "../actions";
import { signupSchema, type SignupInput } from "../schemas";
import { FormAlert, FormField } from "./form-field";
import { GoogleSignInButton } from "./google-signin-button";
import { PasswordInput } from "./password-input";

export function SignupForm({ referralCode = "" }: { referralCode?: string }) {
  const router = useRouter();

  // Preserve a referral through the Google OAuth round trip. The cookie is
  // only consulted when a brand-new profile is provisioned server-side.
  useEffect(() => {
    const code = referralCode.trim().toUpperCase();
    if (!code) return;
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${REFERRAL_COOKIE_NAME}=${encodeURIComponent(code)}; Path=/; Max-Age=${60 * 60 * 24 * 30}; SameSite=Lax${secure}`;
  }, [referralCode]);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignupInput>({
    resolver: zodResolver(signupSchema),
    mode: "onBlur",
    defaultValues: {
      agreeToTerms: undefined as unknown as true,
      referralCode: referralCode.toUpperCase(),
    },
  });

  const onSubmit = async (values: SignupInput) => {
    setServerError(null);
    const result = await signupAction(values);

    if (!result.success) {
      setServerError(result.error ?? "We couldn't create your account. Please try again.");
      return;
    }

    router.push(`${ROUTES.VERIFY_EMAIL}?email=${encodeURIComponent(values.email)}`);
  };

  return (
    <div className="space-y-8">
      <div className="space-y-3 text-center">
        <h1 className="font-serif text-4xl tracking-tight text-neutral-950">
          Create <em className="italic text-rose-800">your</em> account
        </h1>
        <p className="text-[0.95rem] leading-relaxed text-neutral-600">
          Join Lily Waist Line for faster checkout, order tracking, and exclusive offers.
        </p>
      </div>

      {serverError && <FormAlert tone="error" message={serverError} />}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <div className="grid grid-cols-2 gap-4">
          <FormField id="firstName" label="First name" error={errors.firstName?.message}>
            <Input
              id="firstName"
              autoComplete="given-name"
              placeholder="Jane"
              aria-invalid={!!errors.firstName}
              {...register("firstName")}
            />
          </FormField>
          <FormField id="lastName" label="Last name" error={errors.lastName?.message}>
            <Input
              id="lastName"
              autoComplete="family-name"
              placeholder="Smith"
              aria-invalid={!!errors.lastName}
              {...register("lastName")}
            />
          </FormField>
        </div>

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

        <FormField
          id="referralCode"
          label="Referral code (optional)"
          hint="Friends get a welcome bonus after their first paid order."
          error={errors.referralCode?.message}
        >
          <Input
            id="referralCode"
            autoComplete="off"
            placeholder="Enter code"
            aria-invalid={!!errors.referralCode}
            className="uppercase"
            {...register("referralCode")}
          />
        </FormField>

        <FormField
          id="password"
          label="Password"
          error={errors.password?.message}
          hint="At least 8 characters. Choose something unique to this account."
        >
          <PasswordInput
            id="password"
            placeholder="Create a password"
            autoComplete="new-password"
            aria-invalid={!!errors.password}
            {...register("password")}
          />
        </FormField>

        <FormField id="confirmPassword" label="Confirm password" error={errors.confirmPassword?.message}>
          <PasswordInput
            id="confirmPassword"
            placeholder="Repeat your password"
            autoComplete="new-password"
            aria-invalid={!!errors.confirmPassword}
            {...register("confirmPassword")}
          />
        </FormField>

        <div className="space-y-1.5">
          <label className="flex cursor-pointer items-start gap-2.5 text-sm leading-relaxed text-neutral-700">
            <input
              type="checkbox"
              className="mt-0.5 size-[18px] shrink-0 rounded border-neutral-300 accent-rose-800"
              aria-invalid={!!errors.agreeToTerms}
              {...register("agreeToTerms")}
            />
            <span>
              I agree to the{" "}
              <Link href={ROUTES.TERMS} className="font-semibold text-rose-800 underline-offset-4 hover:underline">
                Terms of Service
              </Link>{" "}
              and{" "}
              <Link href={ROUTES.PRIVACY} className="font-semibold text-rose-800 underline-offset-4 hover:underline">
                Privacy Policy
              </Link>
            </span>
          </label>
          {errors.agreeToTerms && (
            <p className="text-sm text-rose-600" role="alert">
              {errors.agreeToTerms.message}
            </p>
          )}
        </div>

        <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="animate-spin" aria-hidden />}
          {isSubmitting ? "Creating account…" : "Create account"}
        </Button>
      </form>

      <div className="flex items-center gap-4" aria-hidden>
        <span aria-hidden className="h-px flex-1 bg-rose-100" />
        <span className="text-[0.65rem] font-bold uppercase tracking-[0.24em] text-rose-700">or</span>
        <span aria-hidden className="h-px flex-1 bg-rose-100" />
      </div>

      <GoogleSignInButton />

      <p className="text-center text-sm text-neutral-500">
        Already have an account?{" "}
        <Link href={ROUTES.LOGIN} className="font-semibold text-rose-800 underline-offset-4 hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
