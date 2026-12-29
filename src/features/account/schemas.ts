import { z } from "zod";

/**
 * Profile update. `email` is accepted for form convenience but handled
 * specially in the action: Supabase must confirm the new address before
 * the Prisma profile email changes (see actions.ts).
 */
export const updateProfileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters")
    .max(100, "Full name must be at most 100 characters"),
  email: z.string().trim().toLowerCase().pipe(z.email("Invalid email address")),
  phone: z
    .string()
    .trim()
    .max(32, "Phone number is too long")
    .optional()
    .or(z.literal("")),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

/**
 * True when the requested email is the user's current login email
 * (case/whitespace-insensitive). Email changes must be confirmed via
 * Supabase Auth before the Prisma profile email is updated.
 */
export function isLoginEmailUnchanged(currentEmail: string, requestedEmail: string): boolean {
  return currentEmail.trim().toLowerCase() === requestedEmail.trim().toLowerCase();
}

// ── Addresses ────────────────────────────────────────────────

const optionalText = (max: number, message: string) =>
  z.string().trim().max(max, message).optional();

export const addressFieldsSchema = z.object({
  label: optionalText(30, "Label must be 30 characters or less"),
  firstName: z.string().trim().min(1, "First name is required").max(50),
  lastName: z.string().trim().min(1, "Last name is required").max(50),
  company: optionalText(100, "Company must be 100 characters or less"),
  addressLine1: z
    .string()
    .trim()
    .min(1, "Street address is required")
    .max(200, "Street address is too long"),
  addressLine2: optionalText(200, "Address line 2 is too long"),
  city: z.string().trim().min(1, "City is required").max(100),
  state: z.string().trim().min(1, "State/region is required").max(100),
  postalCode: z.string().trim().min(1, "ZIP / postal code is required").max(20),
  country: z.string().trim().min(1, "Country is required").max(100),
  phone: optionalText(32, "Phone number is too long"),
  isDefault: z.boolean(),
  isBilling: z.boolean(),
});

export const createAddressSchema = addressFieldsSchema;
export type CreateAddressInput = z.infer<typeof createAddressSchema>;

export const updateAddressSchema = addressFieldsSchema.extend({
  id: z.string().min(1, "Address id is required"),
});
export type UpdateAddressInput = z.infer<typeof updateAddressSchema>;

export const addressIdSchema = z.object({
  id: z.string().min(1, "Address id is required"),
});
export type AddressIdInput = z.infer<typeof addressIdSchema>;

/** Serializable address shape shared by server queries and client components. */
export interface AddressSummary {
  id: string;
  label: string | null;
  firstName: string;
  lastName: string;
  company: string | null;
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  phone: string | null;
  isDefault: boolean;
  isBilling: boolean;
  createdAt: string;
}
