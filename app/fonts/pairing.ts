/**
 * The site's type pairing: the ONE line to change to switch fonts. "barlow-inter" is today's look.
 * The others load from app/fonts/alternates.ts and set the --disp, --num, --num-t and --body tokens in
 * app/globals.css (html[data-fonts=...]). Compare them first in the font preview the owner was sent.
 *   "teko-hind"           Teko headlines and numbers, Hind body (Indian Type Foundry, mass poster feel)
 *   "rozha-mukta"         Rozha One headlines, Mukta body, Khand numbers (old school title card)
 *   "ramabhadra-guntur"   Ramabhadra headlines, Hind Guntur body and numbers (Telugu headline face)
 */
export const FONT_PAIRING: FontPairing = "barlow-inter";

export type FontPairing = "barlow-inter" | "teko-hind" | "rozha-mukta" | "ramabhadra-guntur";
