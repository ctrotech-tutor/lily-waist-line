import Image from "next/image";
import Link from "next/link";
import { BadgeCheck, ShoppingBag } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { AccountNav } from "@/features/account/components/account-nav";
import { LogoutButton } from "@/features/auth/components/logout-button";
import { requireUser } from "@/lib/auth";
import { ROUTES } from "@/lib/config/routes";
import { cn } from "@/lib/utils";

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

/**
 * Account area shell. Middleware already guarantees a verified session
 * for /account/*; requireUser() re-checks server-side (defense in depth)
 * and supplies the profile header.
 */
export default async function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser(ROUTES.ACCOUNT);

  return (
    <div className="min-h-screen bg-porcelain">
      <header className="sticky top-0 z-40 border-b border-rose-800/80 bg-neutral-100/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3.5">
          <Link href={ROUTES.HOME} aria-label="Lily Waist Line home">
            <Image
              src="/logo-gold.png"
              alt="Lily Waist Line"
              width={160}
              height={54}
              priority
              className="h-9 w-auto object-contain"
            />
          </Link>
          <div className="flex items-center gap-2.5">
            <Link
              href={ROUTES.SHOP}
              className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "hidden sm:inline-flex")}
            >
              <ShoppingBag aria-hidden /> Continue shopping
            </Link>
            <LogoutButton variant="outline" />
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-5 py-8 lg:py-12">
        <div className="grid gap-6 lg:grid-cols-[260px_1fr] lg:gap-8">
          <aside className="space-y-4 self-start lg:sticky lg:top-24">
            <div className="brand-sheen rounded-[1.75rem] border border-rose-800 bg-gradient-to-br from-neutral-100 to-blush/50 p-5 shadow-card">
              <div className="flex items-center gap-3.5">
                <span className="relative flex size-13 shrink-0 items-center justify-center overflow-hidden rounded-full bg-rose-900 font-serif text-lg font-semibold text-rose-200 ring-2 ring-gold-soft/70">
                  {user.avatarUrl ? (
                    <Image
                      src={user.avatarUrl}
                      alt=""
                      fill
                      sizes="52px"
                      className="object-cover"
                    />
                  ) : (
                    initials(user.fullName) || "?"
                  )}
                </span>
                <span className="min-w-0">
                  <span className="block truncate font-serif text-lg leading-tight tracking-tight text-neutral-950">
                    {user.fullName}
                  </span>
                  <span className="block truncate text-xs text-neutral-500">{user.email}</span>
                </span>
              </div>
              <div className="mt-4 border-t border-rose-800/80 pt-3.5">
                {user.emailVerified ? (
                  <Badge variant="gold">
                    <BadgeCheck className="size-3.5" aria-hidden /> Email verified
                  </Badge>
                ) : (
                  <Badge variant="outline">Email not verified yet</Badge>
                )}
              </div>
            </div>

            <h1 className="sr-only">My account</h1>
            <AccountNav />
          </aside>

          <main id="main-content" className="min-w-0">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
