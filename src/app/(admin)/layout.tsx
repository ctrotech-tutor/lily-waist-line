import Image from "next/image";
import Link from "next/link";

import { LogoutButton } from "@/features/auth/components/logout-button";
import { requireAdminPage } from "@/features/admin/guards";
import { ROUTES } from "@/lib/config/routes";

/**
 * Admin shell (Phase 6: orders only; dashboard/products/settings land
 * in Phase 7). requireAdminPage() runs the requireAdmin gate; server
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
          <Link href={ROUTES.ADMIN_ORDERS} aria-label="Lily Waist Line admin — orders" className="flex items-center gap-3">
            <Image
              src="/logo.png"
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
        <nav aria-label="Admin" className="mb-8 flex gap-2">
          <Link
            href={ROUTES.ADMIN_ORDERS}
            className="rounded-full bg-neutral-950 px-4 py-2 text-sm font-medium text-white"
          >
            Orders
          </Link>
          <span className="hidden items-center rounded-full px-4 py-2 text-sm text-neutral-400 sm:inline-flex">
            Products &amp; settings — coming in Phase 7
          </span>
        </nav>
        <main className="min-w-0">{children}</main>
      </div>
    </div>
  );
}
