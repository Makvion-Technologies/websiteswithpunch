const isDev = process.env.NODE_ENV === "development";
const onVercel = Boolean(process.env.VERCEL);

/**
 * Content-Security-Policy. Pages are static/ISR, so per-request nonces aren't possible:
 * scripts allow 'self' + 'unsafe-inline' (Next's inline bootstrap and the theme script) and
 * third-party scripts only from Vercel Analytics and Microsoft Clarity. 'unsafe-eval' is dev only.
 * Dodo Payments checkout and the customer portal open as full-page redirects, so they need
 * no CSP entries (no Dodo script, frame or form runs on our pages).
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://va.vercel-scripts.com https://www.clarity.ms https://*.clarity.ms`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://www.clarity.ms https://*.clarity.ms https://c.bing.com",
  "font-src 'self' data:",
  `connect-src 'self' https://vitals.vercel-insights.com https://www.clarity.ms https://*.clarity.ms https://c.bing.com${isDev ? " ws: wss:" : ""}`,
  "frame-src 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "object-src 'none'",
  "manifest-src 'self'",
  "worker-src 'self' blob:",
  ...(onVercel ? ["upgrade-insecure-requests"] : []),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  // Two years, subdomains included: meets the hstspreload.org requirements.
  ...(isDev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" }]),
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), usb=(), browsing-topics=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  experimental: {
    // Signed-in pages are dynamic (read per user), and Next's default is to refetch them on every
    // click. Keep a visited page's payload for 30s in the browser, so hopping between sidebar tabs
    // (and Back) is instant. Every mutation calls router.refresh(), which drops this cache, and
    // the sign-out is a full page load, so nothing stays stale after a change.
    staleTimes: { dynamic: 30, static: 180 },
  },
  // Blog posts are plain markdown files in src/content/blog/posts, imported as strings at build time
  // (Turbopack's "raw" module type, the same as webpack's asset/source).
  turbopack: {
    rules: { "*.md": { type: "raw" } },
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Signed-in pages and API replies never belong in a shared cache.
      // (/api/tools/* sets its own short public cache for the free checkers.)
      // The tour video, captions and poster: a week in the browser cache, so replays don't re-download.
      { source: "/video/:file*", headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" }] },
      { source: "/api/((?!tools/).*)", headers: [{ key: "Cache-Control", value: "no-store" }] },
    ];
  },
};

export default nextConfig;
