import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { ROUTES } from "@/lib/config/routes";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="font-serif text-6xl text-rose-700">404</p>
      <h1 className="font-serif text-2xl text-neutral-950">Page not found</h1>
      <p className="text-neutral-500">
        The page you&apos;re looking for may have moved or no longer exists.
      </p>
      <div className="flex gap-2">
        <Link href={ROUTES.SHOP} className={buttonVariants()}>
          Continue shopping
        </Link>
        <Link href={ROUTES.HOME} className={buttonVariants({ variant: "outline" })}>
          Go home
        </Link>
      </div>
    </main>
  );
}
