"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, LogOut } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface LogoutButtonProps {
  variant?: "ghost" | "outline" | "secondary";
  className?: string;
  showLabel?: boolean;
}

/** Signs out via server action, then hard-refreshes to the login page. */
export function LogoutButton({
  variant = "ghost",
  className,
  showLabel = true,
}: LogoutButtonProps) {
  const router = useRouter();
  const [pending, setPending] = React.useState(false);

  const handleLogout = async () => {
    setPending(true);
    try {
      const { logoutAction } = await import("../actions");
      await logoutAction();
    } catch {
      // Even on failure, leave the account area - cookies may be stale.
    }
    router.push("/login");
    router.refresh();
  };

  return (
    <Button
      type="button"
      variant={variant}
      size="sm"
      onClick={handleLogout}
      disabled={pending}
      className={cn("gap-1.5", className)}
      aria-label="Sign out"
    >
      {pending ? (
        <Loader2 className="animate-spin" aria-hidden />
      ) : (
        <LogOut aria-hidden />
      )}
      {showLabel && "Sign out"}
    </Button>
  );
}
