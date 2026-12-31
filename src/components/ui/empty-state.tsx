import * as React from "react";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  children?: React.ReactNode;
  className?: string;
  /** Compact variant for in-card and in-section empty notes. */
  compact?: boolean;
  titleLevel?: 2 | 3;
}

/**
 * Shared storefront empty state (Tier 6 phase 5): brand-sheen dashed
 * panel, circled rose icon, serif title, and an optional action row.
 * Presentation only; callers keep their own copy and links.
 */
export function EmptyState({
  icon: Icon,
  title,
  description,
  children,
  className,
  compact = false,
  titleLevel = 2,
}: EmptyStateProps) {
  const Title = titleLevel === 3 ? "h3" : "h2";

  return (
    <div
      className={cn(
        "brand-sheen flex flex-col items-center gap-4 rounded-[2rem] border border-dashed border-rose-300 bg-gradient-to-br from-neutral-100 to-blush/50 text-center shadow-card",
        compact ? "px-6 py-9" : "px-6 py-16",
        className,
      )}
    >
      <span
        className={cn(
          "flex items-center justify-center rounded-full bg-rose-900 text-rose-300 shadow-card",
          compact ? "size-12" : "size-14",
        )}
      >
        <Icon className={compact ? "size-6" : "size-7"} aria-hidden />
      </span>
      <div className="space-y-1.5">
        <Title
          className={cn(
            "font-serif tracking-tight text-neutral-950",
            compact ? "text-2xl" : "text-3xl font-medium",
          )}
        >
          {title}
        </Title>
        {description && (
          <p className="mx-auto max-w-sm text-sm leading-relaxed text-neutral-600">
            {description}
          </p>
        )}
      </div>
      {children}
    </div>
  );
}
