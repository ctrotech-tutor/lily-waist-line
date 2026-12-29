import type { Metadata } from "next";
import { Cormorant_Garamond, Manrope } from "next/font/google";
import { Toaster } from "sonner";

import { StorefrontPageTracker } from "@/features/observability/components/storefront-page-tracker";

import "./globals.css";

const displayFont = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-display-loaded",
  display: "swap",
});

const sansFont = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-sans-loaded",
  display: "swap",
});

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
    images: [
      {
        url: "/og-img.png",
        width: 1200,
        height: 630,
        alt: "Lily Waist Line gold logo on dark bronze, waist trainers and sculptwear",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Lily Waist Line | Waist Trainers & Sculptwear",
    description:
      "Premium waist trainers and sculptwear in Light, Medium, and High compression, sizes S–XL.",
    images: ["/og-img.png"],
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "16x16 32x32 48x48" },
      { url: "/icon-192.png", type: "image/png", sizes: "192x192" },
      { url: "/icon-512.png", type: "image/png", sizes: "512x512" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${displayFont.variable} ${sansFont.variable}`}>
      <body className="min-h-screen bg-porcelain font-sans text-neutral-900 antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-neutral-950 focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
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
