import type { Metadata } from "next";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AvatarUploader } from "@/features/account/components/avatar-uploader";
import { ProfileForm } from "@/features/account/components/profile-form";
import { FormAlert } from "@/features/auth/components/form-field";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Profile — Lily Waist Line" };

export default async function AccountProfilePage() {
  const user = await requireUser();

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-2xl text-neutral-950">Profile settings</h2>
        <p className="mt-1 text-sm text-neutral-500">
          Manage your photo, contact details, and sign-in email.
        </p>
      </div>

      {!user.emailVerified && (
        <FormAlert
          tone="info"
          message="Your email isn't verified yet. Check your inbox for the confirmation link — some features unlock after verification."
        />
      )}

      <Card>
        <CardHeader>
          <CardTitle>Photo</CardTitle>
          <CardDescription>Shown on your account and order pages.</CardDescription>
        </CardHeader>
        <CardContent>
          <AvatarUploader fullName={user.fullName} avatarUrl={user.avatarUrl} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Personal information</CardTitle>
          <CardDescription>
            Email changes take effect after you confirm the new address from its inbox.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ProfileForm
            user={{ fullName: user.fullName, email: user.email, phone: user.phone }}
          />
        </CardContent>
      </Card>
    </div>
  );
}
