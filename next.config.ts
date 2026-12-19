import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  devIndicators: false,
  experimental: {
    // Required for unauthorized() and its /unauthorized fallback UI.
    authInterrupts: true,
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
