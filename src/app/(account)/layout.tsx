import Image from "next/image";
import Link from "next/link";

import { LogoutButton } from "@/features/auth/components/logout-button";
import { requireUser } from "@/lib/auth";
import { ROUTES } from "@/lib/config/routes";

const NAV_ITEMS = [
  { href: ROUTES.ACCOUNT, label: "Profile" },
  { href: ROUTES.ADDRESSES, label: "Addresses" },
  { href: ROUTES.ORDERS, label: "Orders" },
  { href: ROUTES.LOYALTY, label: "Loyalty & referrals" },
] as const;

/**
 * Account area shell. Middleware already guarantees a verified session
 * for /account/*; requireUser() re-checks server-side (defense in depth)
 * and supplies the profile header. Orders land in Phase 6.
 */
export default async function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser(ROUTES.ACCOUNT);

  return (
    <div className="min-h-screen bg-neutral-50">
      <header className="border-b border-neutral-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4">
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
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium leading-tight text-neutral-950">{user.fullName}</p>
              <p className="text-xs leading-tight text-neutral-500">{user.email}</p>
            </div>
            <LogoutButton variant="outline" />
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-5 py-8 lg:py-12">
        <div className="grid gap-8 lg:grid-cols-[220px_1fr]">
          <aside>
            <h1 className="font-serif text-2xl text-neutral-950">My account</h1>
            <p className="mt-1 text-sm text-neutral-500">{user.email}</p>
            <nav aria-label="Account" className="mt-6 flex gap-2 lg:flex-col lg:gap-1">
              {NAV_ITEMS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="rounded-full px-4 py-2 text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-200/70 hover:text-neutral-950 lg:rounded-xl"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </aside>

          <main id="main-content" className="min-w-0">{children}</main>
        </div>
      </div>
    </div>
  );
}
