"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { ROUTES } from "@/lib/config/routes";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: ROUTES.ADMIN, label: "Dashboard", exact: true },
  { href: ROUTES.ADMIN_ORDERS, label: "Orders", exact: false },
  { href: ROUTES.ADMIN_PRODUCTS, label: "Products", exact: false },
  { href: ROUTES.ADMIN_CUSTOMERS, label: "Customers", exact: false },
  { href: ROUTES.ADMIN_REVIEWS, label: "Reviews", exact: false },
  { href: ROUTES.ADMIN_ANALYTICS, label: "Analytics", exact: false },
  { href: ROUTES.ADMIN_BUNDLES, label: "Bundles", exact: false },
  { href: ROUTES.ADMIN_POSTS, label: "Journal", exact: false },
  { href: ROUTES.ADMIN_PHOTOS, label: "Photos", exact: false },
  { href: ROUTES.ADMIN_SETTINGS, label: "Settings", exact: false },
  { href: ROUTES.ADMIN_AUDIT_LOGS, label: "Audit logs", exact: false },
] as const;

/** Admin section nav with pathname-aware active highlighting. */
export function AdminNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Admin" className="mb-8 flex flex-wrap gap-2">
      {NAV_ITEMS.map((item) => {
        const active = item.exact
          ? pathname === item.href
          : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "rounded-full px-4 py-2 text-sm font-medium transition-colors",
              active
                ? "bg-neutral-950 text-white"
                : "bg-white text-neutral-600 ring-1 ring-neutral-200 hover:bg-neutral-100 hover:text-neutral-950",
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
