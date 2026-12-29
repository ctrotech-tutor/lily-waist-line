"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormAlert, FormField } from "@/features/auth/components/form-field";
import type { AuthUser } from "@/lib/auth/types";

import { updateProfileAction } from "../actions";
import { updateProfileSchema, type UpdateProfileInput } from "../schemas";

interface ProfileFormProps {
  user: Pick<AuthUser, "fullName" | "email" | "phone">;
}

export function ProfileForm({ user }: ProfileFormProps) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<UpdateProfileInput>({
    resolver: zodResolver(updateProfileSchema),
    mode: "onBlur",
    defaultValues: {
      fullName: user.fullName,
      email: user.email,
      phone: user.phone ?? "",
    },
  });

  const onSubmit = async (values: UpdateProfileInput) => {
    setServerError(null);
    setNotice(null);

    const result = await updateProfileAction(values);
    if (!result.success) {
      setServerError(result.error);
      return;
    }

    toast.success("Profile saved.");
    if (result.data.emailChangePending) {
      setNotice(
        "We've sent a confirmation link to your new email address. Your profile email will update once you confirm it.",
      );
    }
    router.refresh();
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      {serverError && <FormAlert tone="error" message={serverError} />}
      {notice && <FormAlert tone="info" message={notice} />}

      <FormField id="fullName" label="Full name" error={errors.fullName?.message}>
        <Input
          id="fullName"
          autoComplete="name"
          aria-invalid={!!errors.fullName}
          {...register("fullName")}
        />
      </FormField>

      <FormField
        id="email"
        label="Email address"
        error={errors.email?.message}
        hint="Changing your email requires confirming the new address from its inbox."
      >
        <Input
          id="email"
          type="email"
          autoComplete="email"
          aria-invalid={!!errors.email}
          {...register("email")}
        />
      </FormField>

      <FormField id="phone" label="Phone number" optional error={errors.phone?.message}>
        <Input
          id="phone"
          type="tel"
          autoComplete="tel"
          placeholder="+1 555 000 1234"
          aria-invalid={!!errors.phone}
          {...register("phone")}
        />
      </FormField>

      <div className="flex justify-end pt-1">
        <Button type="submit" size="lg" disabled={isSubmitting || !isDirty}>
          {isSubmitting && <Loader2 className="animate-spin" aria-hidden />}
          {isSubmitting ? "Saving…" : "Save changes"}
        </Button>
      </div>
    </form>
  );
}
