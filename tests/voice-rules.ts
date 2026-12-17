import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * The owner's copy rule (docs/design/VOICE.md) as code, shared by the unit sweep over generated sentences and the
 * e2e lint over rendered pages. Add a phrase here whenever the owner flags one. Never loosen it to make a test pass.
 */

/** Phrases from VOICE.md: contrast pairs, method talk, click instructions, cute closers, grand framing, hedging. */
export const BANNED_PHRASES: RegExp[] = [
  /no favourites/i,
  /no guesswork/i,
  /\bnot before\b/i,
  /\bnot just\b/i,
  /under one roof/i,
  /every hero we track/i,
  /the whole story/i,
  /at a glance/i,
  /dive into/i,
  /\bexplore\b/i,
  /\bdiscover\b/i,
  /\bjourney\b/i,
  /\blandscape\b/i,
  /comprehensive/i,
  /seamless/i,
  /\bunlock/i,
  /whether you[’']re/i,
  /theatre it is/i,
  /won[’']t guess/i,
  /yardstick/i,
  /running totals as the trade/i,
  /every figure links/i,
  /worldwide unless we say otherwise/i,
  /click a row/i,
  /sort buttons are right there/i,
  /fans of the others/i,
  /somebody has to/i,
  /(?:^|[.!?]\s+)Because\b/,
  /(?:^|[.!?]\s+)Here[’']s\b/,
  /\bhonest(?:ly)?\b/i,
  /\bclosest\b/i,
  /we believe/i,
  /\bsimply\b/i,
  /\bjust\b/i,
  /\bactually\b/i,
  /\btruly\b/i,
];

/** Everything wrong with one piece of visible text, after names and titles are taken out. */
export function voiceProblems(text: string): string[] {
  const out: string[] = [];
  const s = text.replace(/\u00a0/g, " ");
  if (s.includes(";")) out.push("semicolon");
  if (s.includes("—")) out.push("em dash");
  // A spaced en dash is only fine between two numbers (a range like 2000 – 2026).
  for (const m of s.matchAll(/(.?) – (.?)/g)) if (!(/\d/.test(m[1]) && /[\d₹]/.test(m[2]))) out.push(`spaced en dash "${m[0]}"`);
  if (/\.\.\./.test(s)) out.push("dramatic ellipsis");
  for (const re of BANNED_PHRASES) {
    const m = re.exec(s);
    if (m) out.push(`banned phrase "${m[0].trim()}"`);
  }
  return out;
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

let namesRe: RegExp | null = null;

/** Film titles and people's names from the data: they keep their own spelling and punctuation, so they are checked out. */
export function stripNames(text: string): string {
  if (!namesRe) {
    const names = new Set<string>();
    const keys = new Set(["title", "name", "displayTitle", "director", "displayName", "n", "t", "music", "hero", "article"]);
    const walk = (v: unknown, key = "") => {
      if (typeof v === "string") {
        if (keys.has(key) && v.length >= 3) {
          names.add(v);
          names.add(v.replace(/ \((?:\d{4} )?(?:film|Telugu film|Tamil film)\)$/, ""));
        }
      } else if (Array.isArray(v)) v.forEach((x) => walk(x, key));
      else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) walk(x, k);
    };
    for (const f of ["lib/data/real/snapshot.json", "lib/data/tolly/films.json", "lib/data/tolly/heroes.json", "lib/data/friday/weeks.json"]) {
      try {
        walk(JSON.parse(readFileSync(join(process.cwd(), f), "utf8")));
      } catch {
        /* a missing data file only means fewer names to strip */
      }
    }
    const list = [...names].filter((n) => /[;—–…]|\.\.\.|\bjust\b|\bjourney\b|\bdiscover|\bhonest|\bactually|\btruly|\bexplore|\blandscape|\bsimply|\bunlock/i.test(n));
    namesRe = list.length ? new RegExp(list.sort((a, b) => b.length - a.length).map(esc).join("|"), "g") : /$^/g;
  }
  return text.replace(namesRe, "Title");
}
