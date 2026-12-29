"use server";

import { revalidatePath } from "next/cache";

import { ROUTES } from "@/lib/config/routes";
import { getAppUrl } from "@/lib/config/site";
import prisma from "@/lib/db/prisma";
import { withUserAction } from "@/lib/security";
import { createClient } from "@/lib/supabase/server";

import {
  isLoginEmailUnchanged,
  updateProfileSchema,
  type UpdateProfileInput,
} from "./schemas";

/**
 * Update the signed-in user's profile.
 *
 * Email changes go through Supabase Auth first (`auth.updateUser({email})`
 * sends a confirmation to the NEW address). The Prisma email is only
 * updated when the confirmation lands and syncAuthUserProfile runs via
 * /auth/callback or the auth webhook - never optimistically.
 */
export async function updateProfileAction(input: UpdateProfileInput) {
  return withUserAction(
    {
      schema: updateProfileSchema,
      data: input,
      requireVerified: true,
      audit: { action: "account.profile.update", entity: "User" },
    },
    async ({ user }, data) => {
      const requestedEmail = data.email.trim().toLowerCase();
      const emailChanged = !isLoginEmailUnchanged(user.email, requestedEmail);

      if (emailChanged) {
        const supabase = await createClient();
        const { error } = await supabase.auth.updateUser(
          { email: requestedEmail },
          { emailRedirectTo: `${getAppUrl()}${ROUTES.AUTH_CALLBACK}?next=${ROUTES.ACCOUNT}` },
        );
        if (error) {
          throw new Error("We couldn't start the email change. Please try again.");
        }
      }

      await prisma.user.update({
        where: { id: user.id },
        data: {
          fullName: data.fullName,
          phone: data.phone ? data.phone : null,
          // email intentionally NOT updated here when changed (see header)
        },
      });

      revalidatePath(ROUTES.ACCOUNT);
      return { emailChangePending: emailChanged };
    },
  );
}
