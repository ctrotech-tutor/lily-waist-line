import Image from "next/image";
import Link from "next/link";
import { Heart, ShoppingBag, User } from "lucide-react";

import { getCartCount } from "@/features/cart/queries";
import { getCurrentUser } from "@/lib/auth";
import { ROUTES } from "@/lib/config/routes";

import { HeaderSearch } from "./header-search";

/**
 * Storefront header (server component). Shows cart count for signed-in
 * users; cart page itself lands in Phase 5 (badge is live already).
 */
export async function SiteHeader() {
  const user = await getCurrentUser().catch(() => null);
  let cartCount = 0;
  if (user) {
    cartCount = await getCartCount(user.id).catch(() => 0);
  }

  return (
    <>
      <div className="bg-neutral-950 px-5 py-2 text-center text-xs font-medium tracking-wide text-white">
        Flat $10 tracked shipping on every order
        <span aria-hidden className="mx-2 text-white/40">·</span>
        30-day returns
      </div>
      <header className="sticky top-0 z-40 border-b border-neutral-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5">
        <Link href={ROUTES.HOME} aria-label="Lily Waist Line home" className="shrink-0">
          <Image
            src="/logo.png"
            alt="Lily Waist Line"
            width={160}
            height={54}
            priority
            className="h-9 w-auto object-contain"
          />
        </Link>

        <nav aria-label="Store" className="hidden items-center gap-6 text-sm font-medium text-neutral-700 lg:flex">
          <Link href={ROUTES.SHOP} className="transition-colors hover:text-rose-800">
            Shop
          </Link>
          <Link href={ROUTES.COLLECTIONS} className="transition-colors hover:text-rose-800">
            Collections
          </Link>
          <Link href={ROUTES.FIT_FINDER} className="transition-colors hover:text-rose-800">
            Fit finder
          </Link>
          <Link href={ROUTES.WISHLIST} className="transition-colors hover:text-rose-800">
            Wishlist
          </Link>
          <Link href={ROUTES.SIZE_GUIDE} className="transition-colors hover:text-rose-800">
            Size guide
          </Link>
          <Link href={ROUTES.ABOUT} className="transition-colors hover:text-rose-800">
            About
          </Link>
        </nav>

        <div className="hidden min-w-0 flex-1 px-3 md:block lg:max-w-sm">
          <HeaderSearch />
        </div>

        <div className="flex items-center gap-1.5">
          <Link
            href={ROUTES.WISHLIST}
            aria-label="Wishlist"
            className="flex size-10 items-center justify-center rounded-full text-neutral-700 transition-colors hover:bg-neutral-100 hover:text-rose-800"
          >
            <Heart className="size-5" aria-hidden />
          </Link>
          <Link
            href={ROUTES.CART}
            aria-label={cartCount > 0 ? `Cart, ${cartCount} items` : "Cart"}
            className="relative flex size-10 items-center justify-center rounded-full text-neutral-700 transition-colors hover:bg-neutral-100 hover:text-rose-800"
          >
            <ShoppingBag className="size-5" aria-hidden />
            {cartCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex min-w-5 items-center justify-center rounded-full bg-rose-700 px-1 py-0.5 text-[11px] font-semibold leading-none text-white">
                {cartCount > 99 ? "99+" : cartCount}
              </span>
            )}
          </Link>
          {user ? (
            <Link
              href={ROUTES.ACCOUNT}
              aria-label={`Your account (${user.email})`}
              className="flex size-10 items-center justify-center rounded-full text-neutral-700 transition-colors hover:bg-neutral-100 hover:text-rose-800"
            >
              <User className="size-5" aria-hidden />
            </Link>
          ) : (
            <Link
              href={ROUTES.LOGIN}
              className="ml-1 hidden rounded-full bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-neutral-800 sm:block"
            >
              Sign in
            </Link>
          )}
        </div>
        </div>
        <div className="border-t border-neutral-100 px-5 py-2.5 md:hidden">
          <HeaderSearch />
        </div>
      </header>
    </>
  );
}
