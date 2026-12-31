import type { Metadata } from "next";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { ROUTES } from "@/lib/config/routes";

export const metadata: Metadata = { title: "Access denied — Lily Waist Line" };

export default function AccessDeniedPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-6 px-6 py-16 text-center">
      <span className="flex size-16 items-center justify-center rounded-full bg-rose-50 text-rose-700">
        <ShieldAlert className="size-8" aria-hidden />
      </span>
      <div className="space-y-2">
        <h1 className="font-serif text-3xl tracking-tight text-neutral-950">Access denied</h1>
        <p className="text-sm leading-relaxed text-neutral-500">
          You don&apos;t have permission to view this page. If you believe this is a mistake,
          please contact support.
        </p>
      </div>
      <Link href={ROUTES.HOME} className={buttonVariants({ size: "lg" })}>
        Back to home
      </Link>
    </main>
  );
}
