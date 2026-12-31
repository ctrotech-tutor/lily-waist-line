"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Gift, MapPin, Package, UserRound, type LucideIcon } from "lucide-react";

import { ROUTES } from "@/lib/config/routes";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  isActive: (pathname: string) => boolean;
}

const NAV_ITEMS: NavItem[] = [
  {
    href: ROUTES.ACCOUNT,
    label: "Profile",
    icon: UserRound,
    isActive: (pathname) => pathname === ROUTES.ACCOUNT,
  },
  {
    href: ROUTES.ADDRESSES,
    label: "Addresses",
    icon: MapPin,
    isActive: (pathname) => pathname.startsWith(ROUTES.ADDRESSES),
  },
  {
    href: ROUTES.ORDERS,
    label: "Orders",
    icon: Package,
    isActive: (pathname) => pathname.startsWith(ROUTES.ORDERS),
  },
  {
    href: ROUTES.LOYALTY,
    label: "Loyalty & referrals",
    icon: Gift,
    isActive: (pathname) => pathname.startsWith(ROUTES.LOYALTY),
  },
];

/** Account sidebar navigation with active route highlighting. */
export function AccountNav() {
  const pathname = usePathname() ?? "";

  return (
    <nav
      aria-label="Account"
      className="flex gap-1.5 overflow-x-auto rounded-[1.5rem] border border-rose-800/80 bg-neutral-100 p-2 shadow-card [scrollbar-width:thin] lg:flex-col lg:overflow-visible"
    >
      {NAV_ITEMS.map((item) => {
        const active = item.isActive(pathname);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-h-11 shrink-0 items-center gap-2.5 rounded-full px-4 py-2.5 text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 lg:rounded-2xl",
              active
                ? "bg-rose-800 text-white shadow-soft"
                : "text-neutral-700 hover:bg-rose-900 hover:text-rose-950",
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
