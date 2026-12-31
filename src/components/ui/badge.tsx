import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold leading-none",
  {
    variants: {
      variant: {
        brand: "bg-rose-700 text-rose-50 shadow-sm",
        soft: "bg-rose-900 text-rose-200",
        ink: "bg-rose-950 text-rose-50 shadow-sm",
        cream: "bg-cream text-neutral-800 border border-neutral-200",
        gold: "bg-gold-soft/60 text-neutral-900",
        outline: "border border-neutral-300 bg-neutral-100/70 text-neutral-800",
      },
    },
    defaultVariants: { variant: "brand" },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
