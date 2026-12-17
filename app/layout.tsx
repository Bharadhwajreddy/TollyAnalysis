import type { Metadata, Viewport } from "next";
import { Playfair_Display } from "next/font/google";
import localFont from "next/font/local";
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
import "./fonts/inter.css";
import { PAIRING_CLASSES } from "./fonts/alternates";
import { FONT_PAIRING } from "./fonts/pairing";
import "./globals.css";
import "./pages2.css";

// Fonts, self-hosted (SIL OFL 1.1, from Google Fonts), so a cold, slow first visit ends in the right faces with
// almost nothing moving. Body text: Inter, inlined in ./fonts/inter.css so it is there at the first paint (a late
// body face re-wraps every paragraph; see that file). Google's split subsets are avoided on purpose: a second file
// fetched later for one glyph (the "₹") made Chrome re-resolve fonts and re-wrap text seconds after load.
//
// The display face ("Stadium", Barlow Condensed, latin): only the weights on screen, 700 for headings and figures and
// 600 for the podium names on phones. "swap", so even a cold visit on a slow phone network ends in the brand face,
// client navigations included (with "optional" it never showed for that whole session). The swap barely moves
// anything: its fallbacks in globals.css are condensed, weight-matched and scaled to its measured widths and line
// metrics (next/font's own Arial fallback is switched off). The face has no "₹": that glyph comes from the fallback.
const barlow = localFont({
  src: [
    { path: "./fonts/barlow-condensed-600-latin.woff2", weight: "600" },
    { path: "./fonts/barlow-condensed-700-latin.woff2", weight: "700" },
  ],
  variable: "--font-barlow",
  display: "swap",
  adjustFontFallback: false,
  // Teko + Hind are on (./fonts/pairing.ts), so Barlow stays on the bench without a preload. Back to true with it.
  preload: false,
});
// The logo: swaps in on next/font's metric-matched Times fallback.
const playfair = Playfair_Display({ variable: "--font-playfair", subsets: ["latin"], weight: ["700"], display: "swap" });

export const metadata: Metadata = {
  title: { default: "Tollywood Analysis · Who is Tollywood’s biggest hero?", template: "%s · Tollywood Analysis" },
  description: "Who is the real No. 1 hero of Tollywood? Every film since 2000, hits and flops, in one score. Made by fans, for fans.",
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
    <html lang="en" className={`${barlow.variable} ${playfair.variable} ${PAIRING_CLASSES[FONT_PAIRING]}`.trim()} data-fonts={FONT_PAIRING} data-scroll-behavior="smooth" suppressHydrationWarning>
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
