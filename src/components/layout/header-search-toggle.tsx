"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { Search } from "lucide-react";

import { cn } from "@/lib/utils";

import { HeaderSearch } from "./header-search";

/**
 * Navbar search disclosure: one icon button that drops a panel
 * holding the live-suggestion search box. The homepage hero keeps
 * its own large search pill, so the bar itself stays uncluttered on
 * every screen size. Escape and outside clicks close the panel and
 * return focus to the button; navigating also closes it.
 */
export function HeaderSearchToggle() {
  const pathname = usePathname() ?? "";
  const [open, setOpen] = React.useState(false);
  const buttonRef = React.useRef<HTMLButtonElement | null>(null);
  const panelRef = React.useRef<HTMLDivElement | null>(null);
  const panelId = `header-search-toggle-${React.useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;

  const previousPathRef = React.useRef(pathname);
  React.useEffect(() => {
    if (previousPathRef.current !== pathname) {
      previousPathRef.current = pathname;
      setOpen(false);
    }
  }, [pathname]);

  React.useEffect(() => {
    if (!open) return;
    panelRef.current?.querySelector<HTMLInputElement>("input")?.focus();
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
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  return (
    <div className="relative shrink-0">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? "Close search" : "Search"}
        onClick={() => setOpen((value) => !value)}
        className={cn(
          "flex size-11 items-center justify-center rounded-full text-inherit transition-colors hover:bg-rose-50 hover:text-rose-900 [.hero-on-dark_&]:hover:bg-white/10 [.hero-on-dark_&]:hover:text-gold-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600",
          open && "bg-white/15",
        )}
      >
        <Search className="size-5" aria-hidden />
      </button>
      {open && (
        <div
          ref={panelRef}
          id={panelId}
          className="animate-fade-in absolute right-0 top-full z-50 mt-2 w-[min(26rem,calc(100vw-2rem))] rounded-3xl bg-white/95 p-2 shadow-lift ring-1 ring-neutral-200/70 backdrop-blur"
        >
          <HeaderSearch />
        </div>
      )}
    </div>
  );
}
