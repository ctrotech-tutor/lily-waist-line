import type { Metadata } from "next";

import { SignupForm } from "@/features/auth/components/signup-form";

export const metadata: Metadata = { title: "Create account — Lily Waist Line" };

export default function SignupPage() {
  return <SignupForm />;
}
