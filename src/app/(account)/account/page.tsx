import type { Metadata } from "next";
import { Camera, UserRound } from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AvatarUploader } from "@/features/account/components/avatar-uploader";
import { ProfileForm } from "@/features/account/components/profile-form";
import { FormAlert } from "@/features/auth/components/form-field";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Profile" };

export default async function AccountProfilePage() {
  const user = await requireUser();

  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <p className="flex items-center gap-3 text-[0.7rem] font-bold uppercase tracking-[0.22em] text-rose-700">
          <span aria-hidden className="h-px w-8 bg-gold" />
          Profile
        </p>
        <div>
          <h2 className="font-serif text-3xl tracking-tight text-neutral-950 sm:text-4xl">
            Profile <em className="italic text-rose-800">settings</em>
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-neutral-500">
            Manage your photo, contact details, and sign-in email.
          </p>
        </div>
      </div>

      {!user.emailVerified && (
        <FormAlert
          tone="info"
          message="Your email isn't verified yet. Check your inbox for the confirmation link. Some features unlock after verification."
        />
      )}

      <Card className="border-rose-100/80 shadow-soft">
        <CardHeader>
          <CardTitle className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-full bg-rose-100 text-rose-800">
              <Camera className="size-4.5" aria-hidden />
            </span>
            Photo
          </CardTitle>
          <CardDescription>Shown on your account and order pages.</CardDescription>
        </CardHeader>
        <CardContent>
          <AvatarUploader fullName={user.fullName} avatarUrl={user.avatarUrl} />
        </CardContent>
      </Card>

      <Card className="border-rose-100/80 shadow-soft">
        <CardHeader>
          <CardTitle className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-full bg-rose-100 text-rose-800">
              <UserRound className="size-4.5" aria-hidden />
            </span>
            Personal information
          </CardTitle>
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
