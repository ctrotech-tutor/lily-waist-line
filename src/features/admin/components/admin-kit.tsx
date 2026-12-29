import * as React from "react";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/**
 * Shared admin presentation primitives (Tier 6 phase 4): consistent page
 * headers, empty states, and stat cards so every console section reads
 * with the same density and hierarchy. Pure presentation, no data logic.
 */

interface AdminPageHeaderProps {
  eyebrow?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
}

export function AdminPageHeader({ eyebrow, title, description, actions }: AdminPageHeaderProps) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-end justify-between gap-4",
        actions && "flex-col items-start sm:flex-row sm:items-end",
      )}
    >
      <div className="space-y-2.5">
        {eyebrow && (
          <p className="flex items-center gap-3 text-[0.68rem] font-bold uppercase tracking-[0.22em] text-rose-700">
            <span aria-hidden className="h-px w-7 bg-gold" />
            {eyebrow}
          </p>
        )}
        <h1 className="font-serif text-4xl tracking-tight text-neutral-950">{title}</h1>
        {description && (
          <p className="max-w-2xl text-sm leading-relaxed text-neutral-500">{description}</p>
        )}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}

interface AdminEmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  children?: React.ReactNode;
}

export function AdminEmptyState({ icon: Icon, title, description, children }: AdminEmptyStateProps) {
  return (
    <div className="brand-sheen flex flex-col items-center gap-4 rounded-[1.75rem] border border-dashed border-rose-200 bg-gradient-to-br from-white to-blush/40 px-6 py-14 text-center shadow-card">
      <span className="flex size-15 items-center justify-center rounded-full bg-rose-100 text-rose-800">
        <Icon className="size-6" aria-hidden />
      </span>
      <div className="space-y-1.5">
        <p className="font-serif text-2xl tracking-tight text-neutral-950">{title}</p>
        {description && (
          <p className="mx-auto max-w-sm text-sm leading-relaxed text-neutral-500">{description}</p>
        )}
      </div>
      {children}
    </div>
  );
}

interface AdminStatCardProps {
  label: string;
  value: string;
  icon: LucideIcon;
  href?: string;
  hint?: string;
}

export function AdminStatCard({ label, value, icon: Icon, href, hint }: AdminStatCardProps) {
  const card = (
    <Card className="h-full border-rose-100/80 shadow-card transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lift">
      <CardContent className="flex items-start gap-3.5 p-5">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-rose-100 text-rose-800 ring-1 ring-rose-200/70">
          <Icon className="size-5" aria-hidden />
        </span>
        <span className="min-w-0">
          <span className="block text-[0.68rem] font-bold uppercase tracking-[0.16em] text-neutral-500">
            {label}
          </span>
          <span className="mt-1 block truncate font-serif text-[1.65rem] font-semibold leading-tight tracking-tight text-neutral-950">
            {value}
          </span>
          {hint && <span className="mt-0.5 block text-xs text-neutral-500">{hint}</span>}
        </span>
      </CardContent>
    </Card>
  );

  return href ? (
    <Link href={href} className="block">
      {card}
    </Link>
  ) : (
    card
  );
}
