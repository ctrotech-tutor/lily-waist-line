import type { Metadata } from "next";
import { Toaster } from "sonner";

import { StorefrontPageTracker } from "@/features/observability/components/storefront-page-tracker";

import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.lilywaistline.com"),
  title: {
    default: "Lily Waist Line | Waist Trainers & Sculptwear",
    template: "%s | Lily Waist Line",
  },
  description:
    "Waist trainers and sculptwear in Light, Medium, and High compression. Sizes S–XL, tracked shipping on every order, and 30-day returns.",
  openGraph: {
    type: "website",
    siteName: "Lily Waist Line",
    title: "Lily Waist Line | Waist Trainers & Sculptwear",
    description:
      "Premium waist trainers and sculptwear in Light, Medium, and High compression, sizes S–XL.",
    url: "https://www.lilywaistline.com",
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-neutral-950 focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
        >
          Skip to main content
        </a>
        {children}
        <StorefrontPageTracker />
        <Toaster richColors position="top-center" closeButton />
      </body>
    </html>
  );
}
