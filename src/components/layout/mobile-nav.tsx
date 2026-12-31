"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createPortal } from "react-dom";
import { ArrowRight, Menu, Sparkles, User, X } from "lucide-react";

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

// Stable no-op subscribe for the mounted check below (client-only portal).
const emptySubscribe = () => () => {};

/**
 * Mobile store navigation. The desktop store nav is hidden below lg,
 * so this disclosure keeps every primary destination reachable by
 * keyboard and touch on small screens: a slide-in drawer with a
 * blurred backdrop, large serif links, a fit-finder card, and the
 * account action pinned at the bottom. Escape closes the panel and
 * returns focus to the button; the panel is portaled to the body so
 * the header's backdrop blur never clips it.
 */
export function MobileNav({
  links = FALLBACK_LINKS,
  signedIn = false,
}: {
  links?: readonly MobileNavLink[];
  signedIn?: boolean;
}) {
  const pathname = usePathname() ?? "";
  const [open, setOpen] = React.useState(false);
  const mounted = React.useSyncExternalStore(emptySubscribe, () => true, () => false);
  const buttonRef = React.useRef<HTMLButtonElement | null>(null);
  const panelRef = React.useRef<HTMLElement | null>(null);
  const closeRef = React.useRef<HTMLButtonElement | null>(null);
  const panelId = "mobile-store-nav";

  const close = React.useCallback(() => setOpen(false), []);

  // The header persists across client-side route changes, so close the
  // drawer whenever the path changes underneath an open panel.
  const previousPathRef = React.useRef(pathname);
  React.useEffect(() => {
    if (previousPathRef.current !== pathname) {
      previousPathRef.current = pathname;
      setOpen(false);
    }
  }, [pathname]);

  React.useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (panelRef.current?.contains(target) || buttonRef.current?.contains(target)) {
        return;
      }
      setOpen(false);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  const isActive = (href: string) =>
    href === ROUTES.HOME ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="lg:hidden">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? "Close navigation menu" : "Open navigation menu"}
        onClick={() => setOpen((value) => !value)}
        className="flex size-11 items-center justify-center rounded-full bg-neutral-100/70 text-neutral-800 shadow-sm backdrop-blur transition-all hover:bg-rose-900 hover:text-rose-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
      >
        {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
      </button>

      {open &&
        mounted &&
        createPortal(
          <>
            <div
              aria-hidden
              onClick={close}
              className="animate-fade-in fixed inset-0 z-50 cursor-pointer bg-rose-950/40 backdrop-blur-[2px]"
            />
            <nav
              id={panelId}
              aria-label="Mobile"
              ref={panelRef}
              className="animate-drawer-in fixed inset-y-0 right-0 z-50 flex w-[88%] max-w-sm flex-col bg-porcelain shadow-lift"
            >
              <div className="flex items-center justify-between px-5 pb-2 pt-5">
                <Link
                  href={ROUTES.HOME}
                  onClick={close}
                  aria-label="Lily Waist Line home"
                  className="shrink-0"
                >
                  <Image
                    src="/logo-gold.png"
                    alt="Lily Waist Line"
                    width={224}
                    height={114}
                    className="h-9 w-auto object-contain"
                  />
                </Link>
                <button
                  ref={closeRef}
                  type="button"
                  aria-label="Close navigation menu"
                  onClick={() => {
                    close();
                    buttonRef.current?.focus();
                  }}
                  className="flex size-11 items-center justify-center rounded-full bg-neutral-100/80 text-neutral-800 shadow-sm transition-colors hover:bg-rose-900 hover:text-rose-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
                >
                  <X className="size-5" aria-hidden />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-3 py-3">
                <ul className="space-y-1">
                  {links.map((link, index) => {
                    const active = isActive(link.href);
                    return (
                      <li key={link.href}>
                        <Link
                          href={link.href}
                          onClick={close}
                          aria-current={active ? "page" : undefined}
                          className={cn(
                            "flex min-h-12 items-center justify-between rounded-2xl px-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400",
                            active
                              ? "bg-rose-900 text-rose-950"
                              : "text-neutral-900 hover:bg-rose-900 hover:text-rose-950",
                          )}
                        >
                          <span className="font-serif text-[1.35rem] font-medium leading-tight">
                            {link.label}
                          </span>
                          <span
                            aria-hidden
                            className={cn(
                              "text-[11px] font-bold tracking-[0.2em]",
                              active ? "text-rose-400" : "text-gold",
                            )}
                          >
                            {String(index + 1).padStart(2, "0")}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div className="space-y-3 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-2">
                <div className="rounded-3xl bg-rose-950 p-5 text-rose-50 shadow-soft">
                  <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-gold-soft">
                    <Sparkles className="size-4" aria-hidden />
                    Fit finder
                  </p>
                  <p className="mt-2 font-serif text-xl font-medium">
                    Not sure where to start?
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-rose-100/85">
                    Answer three quick questions and we will match your trainer,
                    compression, and size.
                  </p>
                  <Link
                    href={ROUTES.FIT_FINDER}
                    onClick={close}
                    className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full bg-neutral-100 px-4 py-2 text-sm font-bold text-rose-200 transition-colors hover:bg-rose-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300"
                  >
                    Take the fit quiz
                    <ArrowRight className="size-4" aria-hidden />
                  </Link>
                </div>

                {signedIn ? (
                  <Link
                    href={ROUTES.ACCOUNT}
                    onClick={close}
                    className="flex min-h-11 items-center justify-center gap-2 rounded-full bg-neutral-100 px-4 py-2.5 text-sm font-bold text-neutral-900 shadow-soft transition-colors hover:bg-rose-900 hover:text-rose-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
                  >
                    <User className="size-4" aria-hidden />
                    Your account
                  </Link>
                ) : (
                  <Link
                    href={ROUTES.LOGIN}
                    onClick={close}
                    className="flex min-h-11 items-center justify-center gap-2 rounded-full bg-rose-800 px-4 py-2.5 text-sm font-bold text-white shadow-soft transition-colors hover:bg-rose-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
                  >
                    <User className="size-4" aria-hidden />
                    Sign in
                  </Link>
                )}

                <p className="pt-1 text-center text-[11px] font-medium uppercase tracking-[0.16em] text-neutral-500">
                  Flat $10 shipping · 30-day returns
                </p>
              </div>
            </nav>
          </>,
          document.body,
        )}
    </div>
  );
}
