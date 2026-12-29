import Image from "next/image";
import Link from "next/link";
import { RotateCcw, Truck } from "lucide-react";

import { ROUTES } from "@/lib/config/routes";

const FOOTER_COLUMNS = [
  {
    title: "Shop",
    links: [
      { href: ROUTES.SHOP, label: "All trainers" },
      { href: ROUTES.COLLECTIONS, label: "Shop by goal" },
      { href: ROUTES.FIT_FINDER, label: "Fit finder" },
      { href: ROUTES.WISHLIST, label: "Wishlist" },
      { href: ROUTES.GALLERY, label: "Customer photos" },
    ],
  },
  {
    title: "Help",
    links: [
      { href: ROUTES.SIZE_GUIDE, label: "Size guide" },
      { href: ROUTES.SHIPPING, label: "Shipping" },
      { href: ROUTES.RETURNS, label: "Returns" },
      { href: ROUTES.FAQ, label: "FAQ" },
      { href: ROUTES.CONTACT, label: "Contact us" },
    ],
  },
  {
    title: "Lily Waist Line",
    links: [
      { href: ROUTES.ABOUT, label: "Our story" },
      { href: ROUTES.JOURNAL, label: "Journal" },
      { href: ROUTES.PRIVACY, label: "Privacy" },
      { href: ROUTES.TERMS, label: "Terms" },
    ],
  },
] as const;

/** Storefront footer (server component) used by shop/checkout/site shells. */
export function SiteFooter() {
  return (
    <footer className="brand-sheen bg-neutral-950 text-neutral-300">
      <div className="mx-auto max-w-7xl px-5 py-14">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Image
              src="/logo-gold.png"
              alt="Lily Waist Line"
              width={160}
              height={54}
              className="h-12 w-auto object-contain"
            />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-neutral-300">
              Waist trainers and sculptwear designed for real support, breathable
              comfort, and a fit that moves with you.
            </p>
            <div className="mt-5 space-y-2 text-sm text-neutral-300">
              <p className="flex items-center gap-2">
                <Truck className="size-4 text-gold-soft" aria-hidden />
                Flat $10 tracked shipping on every order
              </p>
              <p className="flex items-center gap-2">
                <RotateCcw className="size-4 text-gold-soft" aria-hidden />
                30-day easy returns
              </p>
            </div>
          </div>

          {FOOTER_COLUMNS.map((column) => (
            <nav key={column.title} aria-label={column.title}>
              <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-rose-200">
                {column.title}
              </h3>
              <ul className="mt-4 space-y-1.5 text-sm">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="inline-flex min-h-8 items-center rounded-full text-neutral-300 transition-colors hover:text-white focus-visible:text-white"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-neutral-400 sm:flex-row">
          <p>© {new Date().getFullYear()} Lily Waist Line. All rights reserved.</p>
          <p className="font-serif text-sm italic text-neutral-300">
            Shape, support, and all-day comfort.
          </p>
        </div>
      </div>
    </footer>
  );
}
