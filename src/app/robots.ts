import type { MetadataRoute } from "next";
import { publicSite } from "@/lib/site-origin";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/book/",
        "/dashboard",
        "/dev/",
        "/health",
        "/reset-password",
        "/verify-email",
      ],
    },
    sitemap: new URL("/sitemap.xml", publicSite).href,
  };
}
