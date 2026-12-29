import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ShieldAlert } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { ROUTES } from "@/lib/config/routes";

export const metadata: Metadata = { title: "Access denied" };

export default function AccessDeniedPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center gap-6 px-6 py-16 text-center">
      <Image src="/logo-gold.png" alt="Lily Waist Line" width={900} height={455} className="w-44" />
      <span className="flex size-16 items-center justify-center rounded-full bg-rose-100 text-rose-800">
        <ShieldAlert className="size-8" aria-hidden />
      </span>
      <div className="space-y-2.5">
        <h1 className="font-serif text-4xl tracking-tight text-neutral-950">
          Access <em className="italic text-rose-800">denied</em>
        </h1>
        <p className="text-sm leading-relaxed text-neutral-500">
          You don&apos;t have permission to view this page. If you believe this is a mistake,
          please contact support.
        </p>
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        <Link href={ROUTES.HOME} className={buttonVariants({ size: "lg" })}>
          Back to home <ArrowRight className="size-4" aria-hidden />
        </Link>
        <Link href={ROUTES.CONTACT} className={buttonVariants({ size: "lg", variant: "outline" })}>
          Contact support
        </Link>
      </div>
    </main>
  );
}
