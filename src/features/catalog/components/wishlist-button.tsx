"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { Heart, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { ROUTES } from "@/lib/config/routes";
import { cn } from "@/lib/utils";

import { toggleWishlistAction } from "../wishlist-actions";

interface WishlistButtonProps {
  productId: string;
  initialWishlisted?: boolean;
  className?: string;
  /** "lg" = detail-page sized with label. */
  size?: "sm" | "lg";
}

/** Heart toggle with optimistic update; syncs to the server result. */
export function WishlistButton({
  productId,
  initialWishlisted = false,
  className,
  size = "sm",
}: WishlistButtonProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [wishlisted, setWishlisted] = React.useState(initialWishlisted);
  const [pending, setPending] = React.useState(false);

  // Adjust state when the server-rendered prop changes (React's
  // recommended alternative to an effect for prop synchronization).
  const [prevInitialWishlisted, setPrevInitialWishlisted] = React.useState(initialWishlisted);
  if (initialWishlisted !== prevInitialWishlisted) {
    setPrevInitialWishlisted(initialWishlisted);
    setWishlisted(initialWishlisted);
  }

  const handleToggle = async (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    if (pending) return;

    const previous = wishlisted;
    setWishlisted(!previous);
    setPending(true);
    try {
      const result = await toggleWishlistAction({ productId });
      if (!result.success) {
        setWishlisted(previous);
        if (result.code === "UNAUTHORIZED") {
          router.push(
            `${ROUTES.LOGIN}?redirectTo=${encodeURIComponent(pathname ?? ROUTES.SHOP)}`,
          );
        } else {
          toast.error(result.error);
        }
        return;
      }
      setWishlisted(result.data.wishlisted);
      router.refresh();
    } catch {
      setWishlisted(previous);
      toast.error("Something went wrong. Please try again.");
    } finally {
      setPending(false);
    }
  };

  if (size === "lg") {
    return (
      <button
        type="button"
        onClick={handleToggle}
        disabled={pending}
        aria-pressed={wishlisted}
        aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
        className={cn(
          "inline-flex h-12 items-center justify-center gap-2 rounded-full border px-5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 disabled:opacity-60",
          wishlisted
            ? "border-rose-300 bg-rose-900 text-rose-300 hover:bg-rose-900"
            : "border-neutral-300 bg-neutral-100 text-neutral-800 hover:bg-neutral-50",
          className,
        )}
      >
        {pending ? (
          <Loader2 className="size-4.5 animate-spin" aria-hidden />
        ) : (
          <Heart className={cn("size-4.5", wishlisted && "fill-rose-600 text-rose-400")} aria-hidden />
        )}
        {wishlisted ? "Saved to wishlist" : "Add to wishlist"}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={pending}
      aria-pressed={wishlisted}
      aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
      className={cn(
        "flex size-9 items-center justify-center rounded-full bg-neutral-100/95 shadow-md ring-1 ring-black/5 transition-all hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 disabled:opacity-60",
        className,
      )}
    >
      {pending ? (
        <Loader2 className="size-4 animate-spin text-neutral-500" aria-hidden />
      ) : (
        <Heart
          className={cn(
            "size-4.5 transition-colors",
            wishlisted ? "fill-rose-600 text-rose-400" : "text-neutral-500",
          )}
          aria-hidden
        />
      )}
    </button>
  );
}
