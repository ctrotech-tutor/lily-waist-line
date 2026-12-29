import Image from "next/image";
import Link from "next/link";

import { LogoutButton } from "@/features/auth/components/logout-button";
import { AdminNav } from "@/features/admin/components/admin-nav";
import { requireAdminPage } from "@/features/admin/guards";
import { ROUTES } from "@/lib/config/routes";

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

  return (
    <div className="min-h-screen bg-neutral-50">
      <header className="border-b border-neutral-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4">
          <Link href={ROUTES.ADMIN} aria-label="Lily Waist Line admin dashboard" className="flex items-center gap-3">
            <Image
              src="/logo-gold.png"
              alt="Lily Waist Line"
              width={160}
              height={54}
              priority
              className="h-9 w-auto object-contain"
            />
            <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-800">
              Admin
            </span>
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

      <div className="mx-auto max-w-7xl px-5 py-8 lg:py-10">
        <AdminNav />
        <main id="main-content" className="min-w-0">{children}</main>
      </div>
    </div>
  );
}
