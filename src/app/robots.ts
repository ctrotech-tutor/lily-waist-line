import type { MetadataRoute } from "next";
import { getAppUrl } from "@/lib/config/site";

export default function robots(): MetadataRoute.Robots {
  const base = getAppUrl();
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/admin",
        "/account",
        "/cart",
        "/checkout",
        "/login",
        "/signup",
        "/forgot-password",
        "/reset-password",
        "/verify-email",
        "/auth/",
        "/api/",
        "/order/",
        "/orders",
      ],
    },
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
