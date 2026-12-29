"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * Sticky storefront header shell. Transparent at the top of the page
 * (no bottom border), then frosted porcelain glass with a soft shadow
 * once the shopper scrolls. The vertical padding contracts slightly
 * when scrolled so the bar feels lighter, never heavier. On pages
 * with a dark hero (`heroDark`), the unscrolled bar switches to light
 * text (the `hero-on-dark` hook) so it stays readable on the photo.
 * Rendered on the server as a wrapper around this client shell so cart, account,
 * and search data fetching stay server-side.
 */
export function HeaderShell({
  children,
  heroDark = false,
}: {
  children: React.ReactNode;
  heroDark?: boolean;
}) {
  const [scrolled, setScrolled] = React.useState(false);

  React.useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      setScrolled(window.scrollY > 8);
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 transition-[background-color,box-shadow] duration-300",
        scrolled
          ? "bg-porcelain/85 text-neutral-900 shadow-soft backdrop-blur-xl"
          : "bg-transparent shadow-none",
        heroDark && !scrolled && "hero-on-dark text-rose-50",
      )}
    >
      <div
        className={cn(
          "mx-auto max-w-7xl px-4 transition-[padding] duration-300 sm:px-5",
          scrolled ? "py-2.5" : "py-4 sm:py-5",
        )}
      >
        {children}
      </div>
    </header>
  );
}
