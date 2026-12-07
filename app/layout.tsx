import type { Metadata, Viewport } from "next";
import { Barlow_Condensed, Inter, Playfair_Display } from "next/font/google";
import { ViewTransition } from "react";
import { ChartDefs } from "@/components/charts/film-strip";
import { Reveal } from "@/components/layout/reveal";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { THEME_GUARD } from "@/components/layout/theme-toggle";
import { TipLayer } from "@/components/layout/tip-layer";
import { PaletteProvider } from "@/components/search/command-palette";
import "./globals.css";
import "./pages2.css";

const sans = Inter({ variable: "--font-body", subsets: ["latin"], display: "swap" });
const barlow = Barlow_Condensed({ variable: "--font-barlow", subsets: ["latin"], weight: ["500", "600", "700"], display: "swap" });
const playfair = Playfair_Display({ variable: "--font-playfair", subsets: ["latin"], weight: ["700"], display: "swap" });

export const metadata: Metadata = {
  title: { default: "Tollywood Analysis — Who is Tollywood's biggest hero?", template: "%s · Tollywood Analysis" },
  description: "Every Telugu film since 2000: heroes, directors and the films, with one score for every hero.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fffdf9" },
    { media: "(prefers-color-scheme: dark)", color: "#15181d" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${sans.variable} ${barlow.variable} ${playfair.variable}`} suppressHydrationWarning>
      <body className="flex min-h-dvh flex-col">
        <script dangerouslySetInnerHTML={{ __html: THEME_GUARD }} />
        <ChartDefs />
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2 focus:shadow">
          Skip to content
        </a>
        <PaletteProvider>
          <SiteHeader />
          <ViewTransition default="page">
            <main id="main" className="flex-1">
              {children}
            </main>
          </ViewTransition>
          <SiteFooter />
          <TipLayer />
          <Reveal />
        </PaletteProvider>
      </body>
    </html>
  );
}
