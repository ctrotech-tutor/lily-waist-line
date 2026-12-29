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
    "inline-flex rounded-full px-2.5 py-1 text-xs font-semibold",
    status === "ACTIVE" && "bg-emerald-100 text-emerald-900",
    status === "DRAFT" && "bg-amber-100 text-amber-900",
    status === "ARCHIVED" && "bg-neutral-200 text-neutral-600",
  );
}
