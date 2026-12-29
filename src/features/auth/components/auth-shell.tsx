import Image from "next/image";
import Link from "next/link";

import { ROUTES } from "@/lib/config/routes";
import { cn } from "@/lib/utils";

interface AuthShellProps {
  children: React.ReactNode;
  className?: string;
  brandHeading?: string;
  brandSubtext?: string;
  showBrandPanel?: boolean;
}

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
    <div className={cn("flex min-h-screen flex-col bg-white lg:flex-row", className)}>
      {showBrandPanel && (
        <div className="relative hidden overflow-hidden bg-neutral-950 lg:flex lg:w-1/2">
          <Image
            src="/auth-1.png"
            alt="Editorial campaign"
            fill
            priority
            className="object-cover opacity-70"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-transparent to-white" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />

          <div className="absolute inset-0 flex flex-col justify-between p-12 xl:p-20">
            <div className="relative z-10">
              <Link href={ROUTES.HOME} aria-label="Lily Waist Line home">
                <Image
                  src="/logo-gold.png"
                  alt="Lily Waist Line"
                  width={180}
                  height={60}
                  priority
                  className="h-12 w-auto object-contain brightness-0 invert opacity-90 xl:h-14"
                />
              </Link>
            </div>

            <div className="relative z-10 max-w-md space-y-6">
              <h2 className="font-serif text-3xl leading-tight text-white xl:text-4xl">
                {brandHeading}
              </h2>
              <p className="text-sm leading-relaxed text-white/75 xl:text-base">
                {brandSubtext}
              </p>
            </div>
          </div>

          <div
            aria-hidden
            className="absolute bottom-10 right-10 select-none font-serif text-[120px] italic leading-none tracking-tighter text-white opacity-10 xl:text-[160px]"
          >
            LWL
          </div>
        </div>
      )}

      <div
        className={cn(
          "relative flex min-h-screen flex-col items-center justify-center px-5 py-12",
          showBrandPanel ? "w-full lg:w-1/2" : "w-full",
        )}
      >
        {showBrandPanel && (
          <div className="absolute left-0 right-0 top-8 flex justify-center lg:hidden">
            <Link href={ROUTES.HOME} aria-label="Lily Waist Line home">
              <Image
                src="/logo-gold.png"
                alt="Lily Waist Line"
                width={140}
                height={48}
                priority
                className="h-10 w-auto object-contain"
              />
            </Link>
          </div>
        )}
        <div className="w-full max-w-md">{children}</div>
      </div>
    </div>
  );
}
