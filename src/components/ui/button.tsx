import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-semibold tracking-wide transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 focus-visible:ring-offset-2 focus-visible:ring-offset-porcelain active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-rose-700 text-rose-50 shadow-soft hover:-translate-y-px hover:bg-rose-800 hover:shadow-lift",
        secondary:
          "bg-neutral-950 text-neutral-50 shadow-soft hover:-translate-y-px hover:bg-neutral-800 hover:shadow-lift",
        outline:
          "border border-neutral-300 bg-white/80 text-neutral-900 shadow-card backdrop-blur hover:border-rose-300 hover:bg-rose-50 hover:text-rose-900",
        ghost: "text-neutral-700 hover:bg-rose-50 hover:text-rose-900",
        destructive: "bg-red-600 text-white shadow-sm hover:bg-red-700",
        link: "text-rose-700 underline-offset-4 hover:underline",
      },
      size: {
        default: "h-11 px-6",
        sm: "h-9 px-4 text-[13px]",
        lg: "h-13 px-8 text-base",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, type = "button", ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  ),
);
Button.displayName = "Button";

export { Button, buttonVariants };
