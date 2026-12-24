import type { NextConfig } from "next";

export const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Share-card fonts are read from disk at request time where they can be; make sure Vercel bundles them with the card route.
  outputFileTracingIncludes: { "/api/card/*": ["./public/og-fonts/**"] },
  // One ranking: the Tolly Index, Star Score and Rankings pages all live on the Heroes page; Trends is part of Releases.
  // Permanent (308), so search engines move the old URLs' standing to the new pages.
  async redirects() {
    return [
      { source: "/star-score", destination: "/heroes", permanent: true },
      { source: "/rankings", destination: "/heroes", permanent: true },
      { source: "/tolly-index", destination: "/heroes", permanent: true },
      { source: "/trends", destination: "/releases", permanent: true },
      // Old links that still get visits: the changelog moved under /annexure, and these heroes left the site.
      { source: "/changelog", destination: "/annexure/changelog", permanent: true },
      { source: "/hero/dulquer-salmaan", destination: "/heroes", permanent: true },
      { source: "/hero/rajinikanth", destination: "/heroes", permanent: true },
      { source: "/hero/panja-vaisshnav-tej", destination: "/heroes", permanent: true },
      { source: "/hero/vaisshnav-tej", destination: "/heroes", permanent: true },
    ];
  },
  // Every /releases view is a prerendered page (app/releases/y): the address stays /releases?year=…&type=….
  // A rewrite keeps the query string, so the pages below still read it.
  async rewrites() {
    const year = { type: "query" as const, key: "year", value: "(?<year>\\d{4})" };
    const type = { type: "query" as const, key: "type", value: "(?<type>theatrical|ott|dubbed)" };
    return {
      beforeFiles: [
        { source: "/releases", has: [year, type], destination: "/releases/y/:year/:type" },
        { source: "/releases", has: [year], destination: "/releases/y/:year/all" },
        { source: "/releases", has: [type], destination: "/releases/y/now/:type" },
        // Plain /compare is prerendered; only a shared pair is rendered per visit (app/compare/v).
        { source: "/compare", has: [{ type: "query", key: "heroes" }], destination: "/compare/v" },
        { source: "/compare", has: [{ type: "query", key: "h" }], destination: "/compare/v" },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
