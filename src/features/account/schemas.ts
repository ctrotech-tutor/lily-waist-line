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
