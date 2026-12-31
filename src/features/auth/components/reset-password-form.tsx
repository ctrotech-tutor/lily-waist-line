"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/config/routes";

import { resetPasswordAction } from "../actions";
import { resetPasswordSchema, type ResetPasswordInput } from "../schemas";
import { FormAlert, FormField } from "./form-field";
import { PasswordInput } from "./password-input";

/**
 * Set a new password. Rendered only when a recovery session exists
 * (established by /auth/callback); the page handles the no-session case.
 */
export function ResetPasswordForm() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    mode: "onBlur",
  });

  const onSubmit = async (values: ResetPasswordInput) => {
    setServerError(null);
    const result = await resetPasswordAction(values);

    if (!result.success) {
      setServerError(result.error ?? "We couldn't update your password. Please try again.");
      return;
    }

    toast.success("Password updated successfully.");
    router.push(ROUTES.ACCOUNT);
    router.refresh();
  };

  return (
    <div className="space-y-8">
      <div className="space-y-3 text-center">
        <h1 className="font-serif text-4xl tracking-tight text-neutral-950">
          Choose a new <em className="italic text-rose-300">password</em>
        </h1>
        <p className="text-[0.95rem] leading-relaxed text-neutral-600">
          Use at least 8 characters, ideally something unique to this account.
        </p>
      </div>

      {serverError && <FormAlert tone="error" message={serverError} />}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <FormField id="password" label="New password" error={errors.password?.message}>
          <PasswordInput
            id="password"
            placeholder="New password"
            autoComplete="new-password"
            aria-invalid={!!errors.password}
            {...register("password")}
          />
        </FormField>

        <FormField id="confirmPassword" label="Confirm new password" error={errors.confirmPassword?.message}>
          <PasswordInput
            id="confirmPassword"
            placeholder="Repeat your new password"
            autoComplete="new-password"
            aria-invalid={!!errors.confirmPassword}
            {...register("confirmPassword")}
          />
        </FormField>

        <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="animate-spin" aria-hidden />}
          {isSubmitting ? "Updating…" : "Update password"}
        </Button>
      </form>
    </div>
  );
}
