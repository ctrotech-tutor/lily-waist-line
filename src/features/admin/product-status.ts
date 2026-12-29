import { cn } from "@/lib/utils";

/**
 * Status pill classes for admin product rows.
 *
 * Lives in its own pure module (not in the client ProductRowActions
 * component) because server pages import and call it during render.
 * Functions exported from "use client" modules cannot be invoked from
 * Server Components; React throws and the route hits the error boundary.
 */
export function productStatusClassName(status: string): string {
  return cn(
    "inline-flex items-center rounded-full px-3 py-1 text-xs font-bold shadow-sm ring-1 ring-inset",
    status === "ACTIVE" && "bg-emerald-100 text-emerald-950 ring-emerald-300/70",
    status === "DRAFT" && "bg-amber-100 text-amber-950 ring-amber-300/70",
    status === "ARCHIVED" && "bg-cream text-neutral-700 ring-neutral-300/80",
  );
}
