"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  Boxes,
  Camera,
  Layers,
  LayoutDashboard,
  Package,
  ScrollText,
  Settings,
  Star,
  Users,
  type LucideIcon,
} from "lucide-react";

import { ROUTES } from "@/lib/config/routes";
import { cn } from "@/lib/utils";

interface AdminNavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
}

const NAV_ITEMS: AdminNavItem[] = [
  { href: ROUTES.ADMIN, label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: ROUTES.ADMIN_ORDERS, label: "Orders", icon: Package },
  { href: ROUTES.ADMIN_PRODUCTS, label: "Products", icon: Boxes },
  { href: ROUTES.ADMIN_CUSTOMERS, label: "Customers", icon: Users },
  { href: ROUTES.ADMIN_REVIEWS, label: "Reviews", icon: Star },
  { href: ROUTES.ADMIN_ANALYTICS, label: "Analytics", icon: BarChart3 },
  { href: ROUTES.ADMIN_BUNDLES, label: "Bundles", icon: Layers },
  { href: ROUTES.ADMIN_POSTS, label: "Journal", icon: BookOpen },
  { href: ROUTES.ADMIN_PHOTOS, label: "Photos", icon: Camera },
  { href: ROUTES.ADMIN_SETTINGS, label: "Settings", icon: Settings },
  { href: ROUTES.ADMIN_AUDIT_LOGS, label: "Audit logs", icon: ScrollText },
];

/** Admin section nav with pathname-aware active highlighting. */
export function AdminNav() {
  const pathname = usePathname() ?? "";

  return (
    <nav
      aria-label="Admin"
      className="mb-7 flex gap-1 overflow-x-auto rounded-[1.35rem] border border-rose-800/80 bg-neutral-100 p-1.5 shadow-card [scrollbar-width:thin]"
    >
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
              "flex min-h-11 shrink-0 items-center gap-2 rounded-full px-3.5 py-2 text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400",
              active
                ? "bg-rose-800 text-white shadow-soft"
                : "text-neutral-600 hover:bg-rose-900 hover:text-rose-950",
            )}
          >
            <item.icon className="size-4 shrink-0" aria-hidden />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
