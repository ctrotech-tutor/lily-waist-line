import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { ROUTES } from "@/lib/config/routes";

const HELPFUL_LINKS = [
  { href: ROUTES.SIZE_GUIDE, label: "Size guide" },
  { href: ROUTES.FIT_FINDER, label: "Fit finder" },
  { href: ROUTES.JOURNAL, label: "Journal" },
  { href: ROUTES.FAQ, label: "FAQ" },
] as const;

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center gap-6 px-6 py-16 text-center">
      <Image
        src="/logo-gold.png"
        alt="Lily Waist Line"
        width={900}
        height={455}
        priority
        className="w-44"
      />
      <p className="font-serif text-7xl font-semibold tracking-tight text-rose-800 sm:text-8xl">
        404
      </p>
      <div className="space-y-2.5">
        <h1 className="font-serif text-3xl tracking-tight text-neutral-950">
          This page slipped away
        </h1>
        <p className="leading-relaxed text-neutral-500">
          The page you&apos;re looking for may have moved or no longer exists. Let&apos;s get
          you back to something beautiful.
        </p>
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        <Link href={ROUTES.SHOP} className={buttonVariants({ size: "lg" })}>
          Continue shopping <ArrowRight className="size-4" aria-hidden />
        </Link>
        <Link href={ROUTES.HOME} className={buttonVariants({ size: "lg", variant: "outline" })}>
          Go home
        </Link>
      </div>
      <nav aria-label="Helpful pages" className="flex flex-wrap justify-center gap-x-5 gap-y-2 pt-2 text-sm font-semibold text-rose-800">
        {HELPFUL_LINKS.map((link) => (
          <Link key={link.href} href={link.href} className="underline-offset-4 hover:underline">
            {link.label}
          </Link>
        ))}
      </nav>
    </main>
  );
}
