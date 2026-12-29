import Image from "next/image";
import Link from "next/link";
import { Heart, ShoppingBag, User } from "lucide-react";

import { getCartCount } from "@/features/cart/queries";
import { getCurrentUser } from "@/lib/auth";
import { ROUTES } from "@/lib/config/routes";

import { HeaderSearch } from "./header-search";
import { MobileNav } from "./mobile-nav";

const NAV_LINKS = [
  { href: ROUTES.SHOP, label: "Shop" },
  { href: ROUTES.COLLECTIONS, label: "Collections" },
  { href: ROUTES.FIT_FINDER, label: "Fit finder" },
  { href: ROUTES.WISHLIST, label: "Wishlist" },
  { href: ROUTES.SIZE_GUIDE, label: "Size guide" },
  { href: ROUTES.ABOUT, label: "About" },
] as const;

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
      <div className="bg-neutral-950 px-5 py-2.5 text-center text-[11px] font-semibold uppercase leading-relaxed tracking-[0.18em] text-rose-100">
        Flat $10 tracked shipping on every order
        <span aria-hidden className="mx-3 text-gold-soft">✦</span>
        30-day returns
      </div>
      <header className="sticky top-0 z-40 border-b border-neutral-200/70 bg-porcelain/85 backdrop-blur-md">
        <div className="mx-auto flex h-[4.5rem] max-w-7xl items-center justify-between gap-3 px-4 sm:gap-4 sm:px-5">
          <Link href={ROUTES.HOME} aria-label="Lily Waist Line home" className="shrink-0">
            <Image
              src="/logo-gold.png"
              alt="Lily Waist Line"
              width={160}
              height={54}
              priority
              className="h-9 w-auto object-contain sm:h-12"
            />
          </Link>

          <nav aria-label="Store" className="hidden items-center gap-7 text-sm font-semibold text-neutral-700 lg:flex">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="relative rounded-full px-1 py-1 transition-colors after:absolute after:inset-x-1 after:bottom-0 after:h-px after:origin-left after:scale-x-0 after:bg-rose-700 after:transition-transform after:duration-300 hover:text-rose-800 hover:bg-rose-50/70 focus-visible:text-rose-800 focus-visible:after:scale-x-100"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="hidden min-w-0 flex-1 px-3 md:block lg:max-w-sm">
            <HeaderSearch />
          </div>

          <div className="flex items-center gap-1.5">
            <MobileNav links={NAV_LINKS} />
            <Link
              href={ROUTES.WISHLIST}
              aria-label="Wishlist"
              className="hidden size-11 items-center justify-center rounded-full text-neutral-700 transition-colors hover:bg-rose-50 hover:text-rose-800 focus-visible:bg-rose-50 focus-visible:text-rose-800 sm:flex"
            >
              <Heart className="size-5" aria-hidden />
            </Link>
            <Link
              href={ROUTES.CART}
              aria-label={cartCount > 0 ? `Cart, ${cartCount} items` : "Cart"}
              className="relative flex size-11 items-center justify-center rounded-full text-neutral-700 transition-colors hover:bg-rose-50 hover:text-rose-800 focus-visible:bg-rose-50 focus-visible:text-rose-800"
            >
              <ShoppingBag className="size-5" aria-hidden />
              {cartCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex min-w-5 items-center justify-center rounded-full bg-rose-700 px-1 py-0.5 text-[11px] font-semibold leading-none text-white shadow-sm">
                  {cartCount > 99 ? "99+" : cartCount}
                </span>
              )}
            </Link>
            {user ? (
              <Link
                href={ROUTES.ACCOUNT}
                aria-label={`Your account (${user.email})`}
                className="flex size-11 items-center justify-center rounded-full text-neutral-700 transition-colors hover:bg-rose-50 hover:text-rose-800 focus-visible:bg-rose-50 focus-visible:text-rose-800"
              >
                <User className="size-5" aria-hidden />
              </Link>
            ) : (
              <Link
                href={ROUTES.LOGIN}
                className="ml-1 hidden min-h-11 items-center rounded-full bg-neutral-950 px-5 text-sm font-semibold text-rose-50 shadow-soft transition-all hover:-translate-y-px hover:bg-rose-900 sm:inline-flex"
              >
                Sign in
              </Link>
            )}
          </div>
        </div>
        <div className="border-t border-neutral-200/60 px-5 py-2.5 md:hidden">
          <HeaderSearch />
        </div>
      </header>
    </>
  );
}
