/**
 * The site's type pairing: the ONE line to change to switch fonts. "teko-hind" is today's look, the owner's pick.
 * Every pairing but "barlow-inter" loads from app/fonts/alternates.ts and sets the --disp, --num, --num-t and --body tokens in
 * app/globals.css (html[data-fonts=...]). Compare them first in the font preview the owner was sent.
 *   "barlow-inter"        Barlow Condensed headlines and numbers, Inter body (the defaults on :root)
 *   "teko-hind"           Teko headlines and numbers, Hind body (Indian Type Foundry, mass poster feel)
 *   "rozha-mukta"         Rozha One headlines, Mukta body, Khand numbers (old school title card)
 *   "ramabhadra-guntur"   Ramabhadra headlines, Hind Guntur body and numbers (Telugu headline face)
 */
export const FONT_PAIRING: FontPairing = "teko-hind";

export type FontPairing = "barlow-inter" | "teko-hind" | "rozha-mukta" | "ramabhadra-guntur";
