import * as React from "react";

import { cn } from "@/lib/utils";

const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type, ...props }, ref) => (
    <input
      ref={ref}
      type={type}
      className={cn(
        "flex h-11 w-full rounded-2xl border border-neutral-300 bg-neutral-100 px-4 py-2 text-sm text-neutral-950 shadow-sm transition-all placeholder:text-neutral-500 hover:border-rose-300 focus-visible:border-rose-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-rose-600/20 disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = "Input";

export { Input };
