import Image from "next/image";
import Link from "next/link";
import { headers } from "next/headers";
import { Store } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { LogoutButton } from "@/features/auth/components/logout-button";
import { AdminNav } from "@/features/admin/components/admin-nav";
import { requireAdminPage } from "@/features/admin/guards";
import { isAdminHost } from "@/lib/config/admin-host";
import { ROUTES } from "@/lib/config/routes";
import { cn } from "@/lib/utils";

/**
 * Admin shell. requireAdminPage() runs the requireAdmin gate; server
 * actions use withAdminAction() separately.
 */
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireAdminPage();
  // On the admin subdomain "/" rewrites back to /admin, so "View store"
  // points at the canonical storefront host instead.
  const onAdminHost = isAdminHost((await headers()).get("host"));
  const storeHref = onAdminHost
    ? (process.env.NEXT_PUBLIC_APP_URL ?? "https://www.lilywaistline.com").replace(/\/$/, "")
    : ROUTES.HOME;

  return (
    <div className="min-h-screen bg-porcelain">
      <header className="sticky top-0 z-40 border-b border-rose-800/80 bg-neutral-100/85 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3.5">
          <Link href={ROUTES.ADMIN} aria-label="Lily Waist Line admin dashboard" className="flex items-center gap-3">
            <Image
              src="/logo-gold.png"
              alt="Lily Waist Line"
              width={160}
              height={54}
              priority
              className="h-9 w-auto object-contain"
            />
            <span className="rounded-full bg-rose-950 px-3 py-1 text-[0.68rem] font-bold uppercase tracking-[0.18em] text-gold-soft shadow-sm">
              Admin
            </span>
          </Link>
          <div className="flex items-center gap-2.5">
            <Link
              href={storeHref}
              className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "hidden sm:inline-flex")}
            >
              <Store aria-hidden /> View store
            </Link>
            <div className="hidden text-right md:block">
              <p className="text-sm font-semibold leading-tight text-neutral-950">{user.fullName}</p>
              <p className="text-xs leading-tight text-neutral-500">{user.email}</p>
            </div>
            <LogoutButton variant="outline" />
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-5 py-7 lg:py-9">
        <AdminNav />
        <main id="main-content" className="min-w-0">{children}</main>
      </div>
    </div>
  );
}
