"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

const useIsomorphicLayoutEffect =
  typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

interface RevealProps {
  children: React.ReactNode;
  className?: string;
  /** Stagger delay in milliseconds once the block scrolls into view. */
  delay?: number;
  /** Vertical travel distance in pixels. */
  distance?: number;
}

/**
 * Progressive scroll reveal. Content is visible by default (including
 * without JavaScript and for reduced-motion users); only blocks that
 * start below the fold are hidden on mount and revealed by an
 * IntersectionObserver. Transform and opacity only, so no layout shift.
 */
export function Reveal({ children, className, delay = 0, distance = 16 }: RevealProps) {
  const ref = React.useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = React.useState(true);

  useIsomorphicLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const rect = element.getBoundingClientRect();
    if (rect.top <= window.innerHeight * 0.92) return;

    setVisible(false);
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={cn(
        "transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]",
        className,
      )}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? "translateY(0)" : `translateY(${distance}px)`,
        transitionDelay: `${delay}ms`,
      }}
    >
      {children}
    </div>
  );
}
