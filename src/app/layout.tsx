import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { MicrosoftClarity } from "@/components/analytics/clarity";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/Providers";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { AppFooter } from "@/components/AppFooter";
import { SiteChrome } from "@/components/SiteChrome";
import { NAV_HINT_SCRIPT } from "@/components/nav/nav-hint";
import {
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_URL,
  THEME_DARK,
  THEME_LIGHT,
  TITLE_TEMPLATE,
} from "@/lib/site-config";

/** Default share card (X, LinkedIn, Slack…). Absolute URL so every crawler resolves it. */
const OG_IMAGE = {
  url: `${SITE_URL}/og-default.png`,
  width: 1200,
  height: 630,
  type: "image/png",
  alt: `${SITE_NAME}: uptime, SSL and domain expiry monitoring`,
};

// preload: false for both fonts: the text paints at once in the size-matched fallback and swaps when the
// font arrives, instead of 73 KB of fonts competing with the stylesheet for the first paint on slow phones.
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
  preload: false,
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME}: Uptime, SSL & Domain Expiry Monitoring`,
    template: TITLE_TEMPLATE,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "32x32" },
      { url: "/favicon.svg", type: "image/svg+xml" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    url: SITE_URL,
    title: `${SITE_NAME}: Uptime, SSL & Domain Expiry Monitoring`,
    description: SITE_DESCRIPTION,
    locale: "en_US",
    images: [OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME}: Uptime, SSL & Domain Expiry Monitoring`,
    description: SITE_DESCRIPTION,
    images: [OG_IMAGE],
  },
  formatDetection: { telephone: false, email: false, address: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: THEME_LIGHT },
    { media: "(prefers-color-scheme: dark)", color: THEME_DARK },
  ],
};

const themeInitScript = `(function(){try{var t=localStorage.getItem("theme");if(t==="dark")document.documentElement.classList.add("dark");}catch(e){}})();`;

// No session read here: it would make every page dynamic (the tools, is-down and legal pages are
// static). The client SessionProvider resolves it; NAV_HINT_SCRIPT picks the right navbar before paint.
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <script dangerouslySetInnerHTML={{ __html: NAV_HINT_SCRIPT }} />
      </head>
      <body className={`${inter.variable} ${spaceGrotesk.variable} font-body`}>
        <Providers>
          <div className="flex min-h-screen flex-col">
            <Navbar />
            <SiteChrome footer={<Footer />} appFooter={<AppFooter />}>
              {children}
            </SiteChrome>
          </div>
        </Providers>
        {/* Cookie-free Vercel Web Analytics + Speed Insights (only on Vercel deployments). */}
        {process.env.VERCEL ? (
          <>
            <Analytics />
            <SpeedInsights />
          </>
        ) : null}
        {/* Microsoft Clarity: production only, skipped on /admin. See Cookie Policy. */}
        <MicrosoftClarity />
      </body>
    </html>
  );
}
