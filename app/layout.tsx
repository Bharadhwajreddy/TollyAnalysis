import type { Metadata, Viewport } from "next";
import { Barlow_Condensed, Inter, Playfair_Display } from "next/font/google";
import { ViewTransition } from "react";
import { ChartDefs } from "@/components/charts/film-strip";
import { heroThumb } from "@/components/hero/hero-avatar";
import { Intro } from "@/components/home2/intro";
import { Reveal } from "@/components/layout/reveal";
import { ScrollKeeper } from "@/components/layout/scroll-keeper";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { TipLayer } from "@/components/layout/tip-layer";
import { PaletteProvider } from "@/components/search/command-palette";
import { heroPhoto } from "@/lib/constants/photos";
import { DATA_MODE } from "@/lib/env";
import { tollyIndexEnabled } from "@/lib/features";
import { INTRO_GUARD } from "@/lib/intro";
import { THEME_GUARD } from "@/lib/theme";
import { getTollyRanking } from "@/lib/tolly/view";
import "./globals.css";
import "./pages2.css";

// "optional": a font that is not ready by first paint (a cold, slow load) waits for the next page instead of swapping in
// and moving the layout; the metric fallbacks in globals.css stand in. Preloaded, so it is normally there in time.
const sans = Inter({ variable: "--font-body", subsets: ["latin"], display: "optional" });
const barlow = Barlow_Condensed({ variable: "--font-barlow", subsets: ["latin"], weight: ["500", "600", "700"], display: "optional" });
const playfair = Playfair_Display({ variable: "--font-playfair", subsets: ["latin"], weight: ["700"], display: "swap" });

export const metadata: Metadata = {
  title: { default: "Tollywood Analysis — Who is Tollywood’s biggest hero?", template: "%s · Tollywood Analysis" },
  description: "Which Telugu hero is really No. 1? Every film since 2000, hit or flop, adds up to one score per hero. Made by fans, checked like a trade analyst would.",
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

/** How many faces burst out of the clapperboard in the opening (the ranked heroes with a photo, best first). */
const INTRO_FACES = 24;

export default function RootLayout({ children }: LayoutProps<"/">) {
  // The opening films the home page's podium, so it exists only where that page does (real data, index on).
  const faces =
    tollyIndexEnabled() && DATA_MODE === "real"
      ? getTollyRanking()
          .ranked.map((h) => heroThumb(heroPhoto(h.slug)))
          .filter((src): src is string => !!src)
          .slice(0, INTRO_FACES)
      : [];
  return (
    // data-scroll-behavior: page navigations jump to the new page's top at once; smooth scrolling stays for in-page links.
    <html lang="en" className={`${sans.variable} ${barlow.variable} ${playfair.variable}`} data-scroll-behavior="smooth" suppressHydrationWarning>
      <body className="flex min-h-dvh flex-col">
        <script dangerouslySetInnerHTML={{ __html: THEME_GUARD + INTRO_GUARD }} />
        <ChartDefs />
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2 focus:shadow">
          Skip to content
        </a>
        <PaletteProvider>
          {/* Before the page in the tree, so its layout effect runs before the page's own on each navigation. */}
          <ScrollKeeper />
          {/* The opening sits before the page in the DOM, so once it is gone the next Tab lands in the header. */}
          <Intro faces={faces} />
          {/* The stage: what the opening's camera films (a transform on this wrapper only while it plays). */}
          <div id="stage" className="flex min-h-dvh flex-1 flex-col">
            <SiteHeader />
            {/* Page changes: the old page goes at once and the new one rises in, opaque, from its top (globals.css). */}
            <ViewTransition default={{ "same-page": "none", default: "page" }}>
              <main id="main" className="flex-1">
                {children}
              </main>
            </ViewTransition>
            <SiteFooter />
          </div>
          <TipLayer />
          <Reveal />
        </PaletteProvider>
      </body>
    </html>
  );
}
