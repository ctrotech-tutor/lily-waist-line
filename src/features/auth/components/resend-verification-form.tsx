"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { resendVerificationAction } from "../actions";
import { resendVerificationSchema, type ResendVerificationInput } from "../schemas";
import { FormAlert, FormField } from "./form-field";

interface ResendVerificationFormProps {
  /** Prefill (from ?email= or the signed-in unverified user). Still editable. */
  defaultEmail?: string;
}

/** Resend the signup confirmation email. Generic response (no enumeration). */
export function ResendVerificationForm({ defaultEmail }: ResendVerificationFormProps) {
  const [notice, setNotice] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResendVerificationInput>({
    resolver: zodResolver(resendVerificationSchema),
    mode: "onBlur",
    defaultValues: { email: defaultEmail ?? "" },
  });

  const onSubmit = async (values: ResendVerificationInput) => {
    setNotice(null);
    setServerError(null);
    const result = await resendVerificationAction(values);

    if (!result.success) {
      setServerError(result.error ?? "Something went wrong. Please try again.");
      return;
    }
    setNotice(
      result.error ??
        "If an account exists for that email and still needs verification, a new confirmation email is on its way.",
    );
  };

  return (
    <div className="space-y-4">
      {serverError && <FormAlert tone="error" message={serverError} />}
      {notice && <FormAlert tone="success" message={notice} />}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div className="flex-1">
          <FormField id="resend-email" label="Email address" error={errors.email?.message}>
            <Input
              id="resend-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              aria-invalid={!!errors.email}
              {...register("email")}
            />
          </FormField>
        </div>
        <Button type="submit" variant="outline" className="sm:mt-7" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="animate-spin" aria-hidden />}
          {isSubmitting ? "Sending…" : "Resend email"}
        </Button>
      </form>
    </div>
  );
}
