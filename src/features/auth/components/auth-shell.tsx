import Image from "next/image";
import Link from "next/link";
import { BadgeCheck, Gift, Package } from "lucide-react";

import { ROUTES } from "@/lib/config/routes";
import { cn } from "@/lib/utils";

interface AuthShellProps {
  children: React.ReactNode;
  className?: string;
  brandHeading?: string;
  brandSubtext?: string;
  showBrandPanel?: boolean;
}

const BRAND_PERKS = [
  { icon: BadgeCheck, label: "Faster checkout" },
  { icon: Package, label: "Live order tracking" },
  { icon: Gift, label: "Points and referrals" },
] as const;

/**
 * Split-screen auth layout (brand panel + form panel), ported from the
 * legacy design. Server component - pure presentation.
 */
export function AuthShell({
  children,
  className,
  brandHeading = "Shape, support, and all-day comfort.",
  brandSubtext = "Waist trainers with real support, breathable fabric, and a fit that moves when you do.",
  showBrandPanel = true,
}: AuthShellProps) {
  return (
    <div className={cn("flex min-h-screen flex-col overflow-x-clip bg-porcelain lg:flex-row", className)}>
      {showBrandPanel && (
        <div className="relative hidden overflow-hidden bg-rose-950 lg:flex lg:w-[46%] xl:w-1/2">
          <Image
            src="/images/brand/auth-welcome.jpg"
            alt="A customer in a nude waist trainer and cream cardigan by a sunlit arched window"
            fill
            priority
            sizes="50vw"
            className="object-cover object-[62%_center]"
          />
          <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-rose-950/30 via-transparent to-porcelain/60" />
          <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-rose-950/75 via-rose-950/5 to-white/10" />

          <div className="absolute inset-0 flex flex-col justify-between p-10 xl:p-14">
            <div className="relative z-10">
              <Link
                href={ROUTES.HOME}
                aria-label="Lily Waist Line home"
                className="inline-flex rounded-full bg-white/85 px-5 py-2.5 shadow-soft backdrop-blur transition-transform duration-200 hover:-translate-y-px"
              >
                <Image
                  src="/logo-gold.png"
                  alt="Lily Waist Line"
                  width={180}
                  height={60}
                  priority
                  className="h-10 w-auto object-contain xl:h-11"
                />
              </Link>
            </div>

            <div className="relative z-10 max-w-md space-y-5">
              <p className="flex items-center gap-3 text-[0.7rem] font-bold uppercase tracking-[0.24em] text-gold-soft">
                <span aria-hidden className="h-px w-8 bg-gold-soft" />
                Welcome to Lily
              </p>
              <h2 className="font-serif text-4xl leading-[1.12] tracking-tight text-white xl:text-5xl">
                {brandHeading}
              </h2>
              <p className="max-w-sm text-sm leading-relaxed text-white/80 xl:text-base">
                {brandSubtext}
              </p>
              <ul className="flex flex-wrap gap-x-5 gap-y-2 border-t border-white/20 pt-5 text-sm font-medium text-white/85">
                {BRAND_PERKS.map((perk) => (
                  <li key={perk.label} className="flex items-center gap-2">
                    <perk.icon className="size-4 text-gold-soft" aria-hidden />
                    {perk.label}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div
            aria-hidden
            className="pointer-events-none absolute bottom-8 right-8 select-none font-serif text-[130px] italic leading-none tracking-tighter text-white opacity-10 xl:text-[160px]"
          >
            Lily
          </div>
        </div>
      )}

      <div
        className={cn(
          "relative flex min-h-screen flex-col items-center justify-center px-5 py-14",
          showBrandPanel ? "w-full lg:w-[54%] xl:w-1/2" : "w-full",
        )}
      >
        <div aria-hidden className="pointer-events-none absolute -right-32 -top-32 size-80 rounded-full bg-blush/80 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-40 -left-32 size-96 rounded-full bg-gold-soft/30 blur-3xl" />
        {showBrandPanel && (
          <div className="absolute left-0 right-0 top-7 z-10 flex justify-center lg:hidden">
            <Link href={ROUTES.HOME} aria-label="Lily Waist Line home">
              <Image
                src="/logo-gold.png"
                alt="Lily Waist Line"
                width={140}
                height={48}
                priority
                className="h-11 w-auto object-contain"
              />
            </Link>
          </div>
        )}
        <div className="relative z-10 w-full max-w-md">{children}</div>
      </div>
    </div>
  );
}
