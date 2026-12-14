import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Legacy page scripts mutate the DOM directly, so StrictMode double-mounting is disabled.
  reactStrictMode: false,
  poweredByHeader: false,
  // Admin photo uploads are posted through server actions (5 MB images + form overhead).
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
  trailingSlash: false,
  // Smaller picture formats, and each resized picture is kept for a month instead of being made again.
  images: { formats: ["image/avif", "image/webp"], minimumCacheTTL: 2678400 },
  // Another lockfile higher up the disk must not be mistaken for the project root.
  outputFileTracingRoot: process.cwd(),
  async redirects() {
    // Old static-site URLs (about.html, ...) -> clean routes
    return [
      { source: "/index.html", destination: "/", permanent: true },
      ...["about", "services", "insights", "impact", "contact", "privacy", "terms"].map((p) => ({
        source: `/${p}.html`,
        destination: `/${p}`,
        permanent: true,
      })),
      { source: "/index", destination: "/", permanent: true },
    ];
  },
  async headers() {
    const security = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
      // Browsers only honour this over HTTPS, so it is harmless on http://localhost.
      { key: "Strict-Transport-Security", value: "max-age=31536000" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
    ];
    const immutable = [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }];
    return [
      { source: "/:path*", headers: security },
      { source: "/images/:path*", headers: immutable },
      // The film keeps its name if it is swapped, so it is cached for a month rather than for good.
      { source: "/videos/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=2678400" }] },
      { source: "/:file(.*\.ico)", headers: immutable },
    ];
  },
};

export default nextConfig;
