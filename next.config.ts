import { randomBytes } from "node:crypto";
import type { NextConfig } from "next";

// Session key for a hosted demo without a database. Build workers inherit it through the
// environment, and only server code reads it. Real deployments use BETTER_AUTH_SECRET.
const demo = Boolean(process.env.VERCEL) && !process.env.DATABASE_URL;
if (demo) process.env.COMANDA_DEMO_SECRET ??= randomBytes(32).toString("base64url");

const nextConfig: NextConfig = {
  env: demo ? { COMANDA_DEMO_SECRET: process.env.COMANDA_DEMO_SECRET } : {},
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  serverExternalPackages: ["@electric-sql/pglite", "pg"],
  // Read at runtime by the embedded database, so the bundler cannot see them.
  outputFileTracingIncludes: { "/**": ["./drizzle/**/*"] },
  images: {
    // Keep in sync with src/components/ui/photo.tsx
    remotePatterns: [
      { protocol: "https", hostname: "**.graphassets.com" },
      { protocol: "https", hostname: "images.unsplash.com" },
    ],
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 2_678_400,
  },
  experimental: { serverActions: { bodySizeLimit: "4.4mb" } },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
  turbopack: {
    rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } },
  },
};

export default nextConfig;
