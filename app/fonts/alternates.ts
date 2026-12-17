import { Hind, Hind_Guntur, Khand, Mukta, Ramabhadra, Rozha_One, Teko } from "next/font/google";
import type { FontPairing } from "./pairing";

/*
 * The pairings beyond Barlow + Inter (all SIL OFL 1.1, Google Fonts). The ones on the bench are not preloaded:
 * a face downloads only when the pairing that uses it is switched on in ./pairing.ts, so they cost nothing.
 */
// Teko + Hind are on (./pairing.ts), so they preload. Set these back to false if the pairing changes.
const teko = Teko({ subsets: ["latin"], weight: ["600", "700"], variable: "--font-teko", display: "swap", preload: true });
const hind = Hind({ subsets: ["latin"], weight: ["400", "600"], variable: "--font-hind", display: "swap", preload: true });
const rozha = Rozha_One({ subsets: ["latin"], weight: "400", variable: "--font-rozha", display: "swap", preload: false });
const mukta = Mukta({ subsets: ["latin"], weight: ["400", "600", "700"], variable: "--font-mukta", display: "swap", preload: false });
const khand = Khand({ subsets: ["latin"], weight: ["600", "700"], variable: "--font-khand", display: "swap", preload: false });
const ramabhadra = Ramabhadra({ subsets: ["latin"], weight: "400", variable: "--font-ramabhadra", display: "swap", preload: false });
const guntur = Hind_Guntur({ subsets: ["latin"], weight: ["400", "600"], variable: "--font-hind-guntur", display: "swap", preload: false });

/** The next/font variable classes each pairing needs on <html>. */
export const PAIRING_CLASSES: Record<FontPairing, string> = {
  "barlow-inter": "",
  "teko-hind": `${teko.variable} ${hind.variable}`,
  "rozha-mukta": `${rozha.variable} ${mukta.variable} ${khand.variable}`,
  "ramabhadra-guntur": `${ramabhadra.variable} ${guntur.variable}`,
};
