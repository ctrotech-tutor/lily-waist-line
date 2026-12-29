import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronDown, Heart, ShoppingBag, User } from "lucide-react";

import { getCartCount } from "@/features/cart/queries";
import { GOAL_COLLECTIONS } from "@/features/catalog/collections";
import { getCurrentUser } from "@/lib/auth";
import { ROUTES } from "@/lib/config/routes";

import { HeaderSearch } from "./header-search";
import { HeaderShell } from "./header-shell";
import { MobileNav } from "./mobile-nav";

const NAV_LINKS = [
  { href: ROUTES.SHOP, label: "Shop" },
  { href: ROUTES.COLLECTIONS, label: "Collections" },
  { href: ROUTES.FIT_FINDER, label: "Fit finder" },
  { href: ROUTES.WISHLIST, label: "Wishlist" },
  { href: ROUTES.SIZE_GUIDE, label: "Size guide" },
  { href: ROUTES.ABOUT, label: "About" },
] as const;

const NAV_LINK_CLASSES =
  "relative py-1.5 text-sm font-semibold text-neutral-800 transition-colors after:absolute after:inset-x-0 after:-bottom-0.5 after:h-[2px] after:origin-left after:scale-x-0 after:rounded-full after:bg-rose-600 after:transition-transform after:duration-300 hover:text-rose-900 hover:after:scale-x-100 focus-visible:text-rose-900 focus-visible:after:scale-x-100 focus-visible:outline-none";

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
      <div className="bg-rose-950 px-5 py-2.5 text-center text-[11px] font-semibold uppercase leading-relaxed tracking-[0.18em] text-rose-100 sm:text-xs">
        Flat $10 tracked shipping on every order
        <span aria-hidden className="mx-3 text-gold-soft">✦</span>
        30-day returns
        <span aria-hidden className="mx-3 hidden text-gold-soft md:inline">✦</span>
        <span className="hidden md:inline">Sizes S–XL</span>
      </div>
      <HeaderShell>
        <div className="flex items-center justify-between gap-3 sm:gap-4">
          <Link href={ROUTES.HOME} aria-label="Lily Waist Line home" className="shrink-0">
            <Image
              src="/logo-gold.png"
              alt="Lily Waist Line"
              width={224}
              height={114}
              priority
              className="h-10 w-auto object-contain sm:h-12 lg:h-[3.35rem]"
            />
          </Link>

          <nav aria-label="Store" className="hidden items-center gap-6 lg:flex xl:gap-8">
            <Link href={ROUTES.SHOP} className={NAV_LINK_CLASSES}>
              Shop
            </Link>

            <div className="group relative">
              <Link
                href={ROUTES.COLLECTIONS}
                className={`${NAV_LINK_CLASSES} inline-flex items-center gap-1 group-hover:after:scale-x-100 group-focus-within:after:scale-x-100`}
              >
                Collections
                <ChevronDown
                  aria-hidden
                  className="size-3.5 text-rose-700 transition-transform duration-300 group-hover:rotate-180"
                />
              </Link>
              <div className="invisible absolute left-1/2 top-full z-50 w-80 -translate-x-1/2 pt-3 opacity-0 transition-all duration-200 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                <div className="rounded-3xl bg-white p-2 shadow-lift ring-1 ring-neutral-200/70">
                  <ul className="space-y-0.5">
                    {GOAL_COLLECTIONS.map((goal) => (
                      <li key={goal.slug}>
                        <Link
                          href={`/collections/${goal.slug}`}
                          className="flex items-center justify-between gap-3 rounded-2xl px-4 py-3 transition-colors hover:bg-rose-50 focus-visible:bg-rose-50 focus-visible:outline-none"
                        >
                          <span>
                            <span className="block text-sm font-bold text-neutral-950">
                              {goal.name}
                            </span>
                            <span className="block text-xs font-medium text-neutral-500">
                              {goal.tagline}
                            </span>
                          </span>
                          <ArrowRight aria-hidden className="size-4 shrink-0 text-rose-600" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <Link
                    href={ROUTES.COLLECTIONS}
                    className="mt-1.5 flex items-center justify-center gap-2 rounded-2xl bg-rose-50 px-4 py-3 text-sm font-bold text-rose-800 transition-colors hover:bg-rose-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600"
                  >
                    Shop all collections
                    <ArrowRight aria-hidden className="size-4" />
                  </Link>
                </div>
              </div>
            </div>

            {NAV_LINKS.filter(
              (link) => link.href !== ROUTES.SHOP && link.href !== ROUTES.COLLECTIONS,
            ).map((link) => (
              <Link key={link.href} href={link.href} className={NAV_LINK_CLASSES}>
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="hidden min-w-0 flex-1 px-3 md:block lg:max-w-sm">
            <HeaderSearch />
          </div>

          <div className="flex items-center gap-1.5">
            <MobileNav links={NAV_LINKS} signedIn={Boolean(user)} />
            <Link
              href={ROUTES.WISHLIST}
              aria-label="Wishlist"
              className="hidden size-11 items-center justify-center rounded-full text-neutral-700 transition-colors hover:bg-rose-50 hover:text-rose-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 focus-visible:bg-rose-50 focus-visible:text-rose-800 sm:flex"
            >
              <Heart className="size-5" aria-hidden />
            </Link>
            <Link
              href={ROUTES.CART}
              aria-label={cartCount > 0 ? `Cart, ${cartCount} items` : "Cart"}
              className="relative flex size-11 items-center justify-center rounded-full text-neutral-700 transition-colors hover:bg-rose-50 hover:text-rose-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 focus-visible:bg-rose-50 focus-visible:text-rose-800"
            >
              <ShoppingBag className="size-5" aria-hidden />
              {cartCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex min-w-5 items-center justify-center rounded-full bg-rose-700 px-1 py-0.5 text-[11px] font-semibold leading-none text-white ring-2 ring-porcelain shadow-sm">
                  {cartCount > 99 ? "99+" : cartCount}
                </span>
              )}
            </Link>
            {user ? (
              <Link
                href={ROUTES.ACCOUNT}
                aria-label={`Your account (${user.email})`}
                className="flex size-11 items-center justify-center rounded-full text-neutral-700 transition-colors hover:bg-rose-50 hover:text-rose-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 focus-visible:bg-rose-50 focus-visible:text-rose-800"
              >
                <User className="size-5" aria-hidden />
              </Link>
            ) : (
              <Link
                href={ROUTES.LOGIN}
                className="ml-1 hidden min-h-11 items-center rounded-full bg-rose-800 px-5 text-sm font-semibold text-rose-50 shadow-soft transition-all hover:-translate-y-px hover:bg-rose-900 sm:inline-flex"
              >
                Sign in
              </Link>
            )}
          </div>
        </div>
        <div className="pt-3 md:hidden">
          <HeaderSearch />
        </div>
      </HeaderShell>
    </>
  );
}
