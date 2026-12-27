import type { NextConfig } from "next";
import { apiOrigin } from "./src/lib/api-url.mjs";

const nextConfig: NextConfig = {
  distDir: process.env.PLAYWRIGHT_TEST === "1" ? ".next-playwright" : ".next",
  poweredByHeader: false,
  devIndicators: false,
  experimental: {
    // Required for unauthorized() and its /unauthorized fallback UI.
    authInterrupts: true,
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          {
            key: "Content-Security-Policy",
            value: "base-uri 'self'; frame-ancestors 'none'; object-src 'none'",
          },
        ],
      },
      ...["/reset-password", "/verify-email"].map((source) => ({
        source,
        headers: [{ key: "Referrer-Policy", value: "no-referrer" }],
      })),
    ];
  },
  async rewrites() {
    // Both browser APIs must reach the same Express instance as serverViewer.
    const origin = apiOrigin(process.env.API_INTERNAL_ORIGIN);
    if (origin === process.env.SITE_ORIGIN?.replace(/\/+$/, "")) {
      throw new Error("Point API_INTERNAL_ORIGIN to Express to prevent an API rewrite loop.");
    }
    return [
      { source: "/api/auth/:path*", destination: origin + "/api/auth/:path*" },
      { source: "/api/v1/:path*", destination: origin + "/api/v1/:path*" },
    ];
  },
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"] },
    },
  },
};

export default nextConfig;
