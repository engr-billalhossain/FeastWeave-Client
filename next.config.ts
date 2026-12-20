import type { NextConfig } from "next";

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
    // Keep browser cookies on the public host. Express owns every auth route.
    const origin = new URL(
      process.env.API_INTERNAL_ORIGIN ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000",
    ).origin;
    return [{ source: "/api/auth/:path*", destination: origin + "/api/auth/:path*" }];
  },
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"] },
    },
  },
};

export default nextConfig;
