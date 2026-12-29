import Link from "next/link";

import { ROUTES } from "@/lib/config/routes";

const FOOTER_LINKS = [
  { href: ROUTES.SHOP, label: "Shop" },
  { href: ROUTES.COLLECTIONS, label: "Shop by goal" },
  { href: ROUTES.FIT_FINDER, label: "Fit finder" },
  { href: ROUTES.SIZE_GUIDE, label: "Size guide" },
  { href: ROUTES.FAQ, label: "FAQ" },
  { href: ROUTES.JOURNAL, label: "Journal" },
  { href: ROUTES.GALLERY, label: "Customer photos" },
  { href: ROUTES.ABOUT, label: "About" },
  { href: ROUTES.CONTACT, label: "Contact" },
  { href: ROUTES.SHIPPING, label: "Shipping" },
  { href: ROUTES.RETURNS, label: "Returns" },
  { href: ROUTES.PRIVACY, label: "Privacy" },
  { href: ROUTES.TERMS, label: "Terms" },
] as const;

/** Storefront footer (server component) used by shop/checkout/site shells. */
export function SiteFooter() {
  return (
    <footer className="border-t border-neutral-200 bg-neutral-950 py-10 text-neutral-400">
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-5 px-5">
        <nav aria-label="Footer" className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm">
          {FOOTER_LINKS.map((link) => (
            <Link key={link.href} href={link.href} className="transition-colors hover:text-white">
              {link.label}
            </Link>
          ))}
        </nav>
        <p className="text-center text-sm">
          © {new Date().getFullYear()} Lily Waist Line. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
