"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";

import { ROUTES } from "@/lib/config/routes";
import { cn } from "@/lib/utils";

interface MobileNavLink {
  href: string;
  label: string;
}

const FALLBACK_LINKS: MobileNavLink[] = [
  { href: ROUTES.HOME, label: "Home" },
  { href: ROUTES.SHOP, label: "Shop" },
  { href: ROUTES.COLLECTIONS, label: "Collections" },
  { href: ROUTES.FIT_FINDER, label: "Fit finder" },
  { href: ROUTES.WISHLIST, label: "Wishlist" },
  { href: ROUTES.SIZE_GUIDE, label: "Size guide" },
  { href: ROUTES.ABOUT, label: "About" },
];

/**
 * Mobile store navigation (Tier 6 phase 5). The desktop store nav is
 * hidden below lg, so this disclosure keeps every primary destination
 * reachable by keyboard and touch on small screens. Escape closes the
 * panel and returns focus to the button.
 */
export function MobileNav({ links = FALLBACK_LINKS }: { links?: readonly MobileNavLink[] }) {
  const pathname = usePathname() ?? "";
  const [open, setOpen] = React.useState(false);
  const wrapperRef = React.useRef<HTMLDivElement | null>(null);
  const buttonRef = React.useRef<HTMLButtonElement | null>(null);
  const panelId = "mobile-store-nav";

  const close = React.useCallback(() => setOpen(false), []);

  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    const onPointerDown = (event: PointerEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  const isActive = (href: string) =>
    href === ROUTES.HOME ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div ref={wrapperRef} className="lg:hidden">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? "Close navigation menu" : "Open navigation menu"}
        onClick={() => setOpen((value) => !value)}
        className="flex size-11 items-center justify-center rounded-full text-neutral-800 shadow-card ring-1 ring-neutral-200/80 transition-all hover:bg-rose-50 hover:text-rose-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600"
      >
        {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
      </button>

      {open && (
        <nav
          id={panelId}
          aria-label="Mobile"
          className="animate-fade-up absolute inset-x-5 top-full z-50 mt-2 rounded-[1.5rem] border border-rose-100 bg-white p-2 shadow-lift"
        >
          <ul className="grid gap-1">
            {links.map((link) => {
              const active = isActive(link.href);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    onClick={close}
                    className={cn(
                      "flex min-h-11 items-center rounded-2xl px-4 text-sm font-semibold transition-colors",
                      active
                        ? "bg-rose-800 text-white shadow-soft"
                        : "text-neutral-800 hover:bg-rose-50 hover:text-rose-950",
                    )}
                  >
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </div>
  );
}
