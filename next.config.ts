import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  // Private beta: keep out of search engines.
  { key: "X-Robots-Tag", value: "noindex, nofollow" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Share-card fonts are read from disk at request time; make sure Vercel bundles them with the card route.
  outputFileTracingIncludes: { "/api/card/[kind]": ["./lib/og/fonts/**"] },
  // One ranking: the Tolly Index, Star Score and Rankings pages all live on the Heroes page; Trends is part of Releases.
  // Not permanent while the site is in beta.
  async redirects() {
    return [
      { source: "/star-score", destination: "/heroes", permanent: false },
      { source: "/rankings", destination: "/heroes", permanent: false },
      { source: "/tolly-index", destination: "/heroes", permanent: false },
      { source: "/trends", destination: "/releases", permanent: false },
    ];
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
