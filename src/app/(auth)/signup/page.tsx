import type { Metadata } from "next";

import { SignupForm } from "@/features/auth/components/signup-form";

export const metadata: Metadata = { title: "Create account" };

interface SignupPageProps {
  searchParams: Promise<{ ref?: string }>;
}

export default async function SignupPage({ searchParams }: SignupPageProps) {
  const { ref } = await searchParams;
  return <SignupForm referralCode={ref?.trim().toUpperCase() ?? ""} />;
}
