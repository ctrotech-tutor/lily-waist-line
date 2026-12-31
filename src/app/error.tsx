"use client";

import Image from "next/image";
import Link from "next/link";
import { RotateCcw } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { ROUTES } from "@/lib/config/routes";
import { cn } from "@/lib/utils";

export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center gap-6 px-6 py-16 text-center">
      <Image src="/logo-gold.png" alt="Lily Waist Line" width={900} height={455} className="w-44" />
      <div className="space-y-2.5">
        <h1 className="font-serif text-4xl tracking-tight text-neutral-950">
          Something went <em className="italic text-rose-300">wrong</em>
        </h1>
        <p className="leading-relaxed text-neutral-500">
          Something went wrong on our end. Please try again, and if it keeps happening, contact
          support so we can fix it.
        </p>
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        <button onClick={reset} className={cn(buttonVariants({ size: "lg" }))}>
          <RotateCcw className="size-4" aria-hidden /> Try again
        </button>
        <Link href={ROUTES.HOME} className={buttonVariants({ size: "lg", variant: "outline" })}>
          Go home
        </Link>
      </div>
    </main>
  );
}
