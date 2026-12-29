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

import { createAddressAction, updateAddressAction } from "../actions-addresses";
import {
  createAddressSchema,
  type AddressSummary,
  type CreateAddressInput,
} from "../schemas";

interface AddressFormProps {
  /** Existing address to edit; omit for create mode. */
  initial?: AddressSummary | null;
  onDone?: () => void;
  onCancel?: () => void;
}

const EMPTY: CreateAddressInput = {
  label: "",
  firstName: "",
  lastName: "",
  company: "",
  addressLine1: "",
  addressLine2: "",
  city: "",
  state: "",
  postalCode: "",
  country: "United States",
  phone: "",
  isDefault: false,
  isBilling: false,
};

export function AddressForm({ initial, onDone, onCancel }: AddressFormProps) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const isEdit = Boolean(initial);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CreateAddressInput>({
    resolver: zodResolver(createAddressSchema),
    mode: "onBlur",
    defaultValues: initial
      ? {
          label: initial.label ?? "",
          firstName: initial.firstName,
          lastName: initial.lastName,
          company: initial.company ?? "",
          addressLine1: initial.addressLine1,
          addressLine2: initial.addressLine2 ?? "",
          city: initial.city,
          state: initial.state,
          postalCode: initial.postalCode,
          country: initial.country,
          phone: initial.phone ?? "",
          isDefault: initial.isDefault,
          isBilling: initial.isBilling,
        }
      : EMPTY,
  });

  const onSubmit = async (values: CreateAddressInput) => {
    setServerError(null);
    const result = isEdit
      ? await updateAddressAction({ ...values, id: initial!.id })
      : await createAddressAction(values);

    if (!result.success) {
      setServerError(result.error);
      return;
    }

    toast.success(isEdit ? "Address updated." : "Address added.");
    router.refresh();
    onDone?.();
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      {serverError && <FormAlert tone="error" message={serverError} />}

      <FormField id="label" label="Label" optional error={errors.label?.message} hint="e.g. Home, Office">
        <Input id="label" placeholder="Home" aria-invalid={!!errors.label} {...register("label")} />
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="firstName" label="First name" error={errors.firstName?.message}>
          <Input id="firstName" autoComplete="given-name" aria-invalid={!!errors.firstName} {...register("firstName")} />
        </FormField>
        <FormField id="lastName" label="Last name" error={errors.lastName?.message}>
          <Input id="lastName" autoComplete="family-name" aria-invalid={!!errors.lastName} {...register("lastName")} />
        </FormField>
      </div>

      <FormField id="company" label="Company" optional error={errors.company?.message}>
        <Input id="company" autoComplete="organization" aria-invalid={!!errors.company} {...register("company")} />
      </FormField>

      <FormField id="addressLine1" label="Street address" error={errors.addressLine1?.message}>
        <Input
          id="addressLine1"
          autoComplete="address-line1"
          placeholder="1234 Main Street, Apt 5"
          aria-invalid={!!errors.addressLine1}
          {...register("addressLine1")}
        />
      </FormField>

      <FormField id="addressLine2" label="Address line 2" optional error={errors.addressLine2?.message}>
        <Input id="addressLine2" autoComplete="address-line2" aria-invalid={!!errors.addressLine2} {...register("addressLine2")} />
      </FormField>

      <div className="grid gap-4 sm:grid-cols-3">
        <FormField id="city" label="City" error={errors.city?.message}>
          <Input id="city" autoComplete="address-level2" aria-invalid={!!errors.city} {...register("city")} />
        </FormField>
        <FormField id="state" label="State / region" error={errors.state?.message}>
          <Input id="state" autoComplete="address-level1" aria-invalid={!!errors.state} {...register("state")} />
        </FormField>
        <FormField id="postalCode" label="ZIP / postal code" error={errors.postalCode?.message}>
          <Input id="postalCode" autoComplete="postal-code" aria-invalid={!!errors.postalCode} {...register("postalCode")} />
        </FormField>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="country" label="Country" error={errors.country?.message}>
          <Input id="country" autoComplete="country-name" aria-invalid={!!errors.country} {...register("country")} />
        </FormField>
        <FormField id="phone" label="Phone" optional error={errors.phone?.message}>
          <Input id="phone" type="tel" autoComplete="tel" aria-invalid={!!errors.phone} {...register("phone")} />
        </FormField>
      </div>

      <div className="flex flex-wrap gap-x-6 gap-y-2">
        <label className="flex cursor-pointer items-center gap-2.5 text-sm text-neutral-700">
          <input type="checkbox" className="size-[18px] shrink-0 rounded border-neutral-300 accent-rose-800" {...register("isDefault")} />
          Set as default shipping address
        </label>
        <label className="flex cursor-pointer items-center gap-2.5 text-sm text-neutral-700">
          <input type="checkbox" className="size-[18px] shrink-0 rounded border-neutral-300 accent-rose-800" {...register("isBilling")} />
          Use as billing address
        </label>
      </div>

      <div className="flex flex-wrap justify-end gap-2 pt-1">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
            Cancel
          </Button>
        )}
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="animate-spin" aria-hidden />}
          {isSubmitting ? "Saving…" : isEdit ? "Save address" : "Add address"}
        </Button>
      </div>
    </form>
  );
}
