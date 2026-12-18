import { describe, expect, it } from "vitest";
import { getDirectors } from "@/lib/directors";
import { getLedger } from "@/lib/ledger";
import { getHeroSummaries } from "@/lib/ledger-rows";
import { directorSentences, filmSentences, fridaySentences, heroSentences } from "@/lib/sentences";
import { stripNames, voiceProblems } from "../voice-rules";

/**
 * Every generated sentence on the site, for every hero, director and film in the data: the things a fan would
 * screenshot. Names never doubled ("X and X"), no "more hits than misses" on a clean sweep, plurals right at one,
 * curly apostrophes, no false "only ranks Telugu heroes", and the owner's copy rule (no ; or em dash, no AI ticks).
 */
function problems(s: string): string[] {
  const out: string[] = [];
  // Not inside longer titles: "DJ Tillu and Tillu Square" names two films.
  const dup = /(?<![A-Z][\w.’-]* )\b([A-Z][\w.’-]*(?: [A-Z][\w.’-]*)*) (?:and|×|&) \1\b(?! [A-Z])/.exec(s);
  if (dup) out.push(`doubled name "${dup[0]}"`);
  // A clean record must never be described as "more hits than misses" (or the reverse).
  for (const m of s.matchAll(/(\d+) of (?:his |the )?(\d+)\b/g)) {
    const [a, b] = [Number(m[1]), Number(m[2])];
    if (a === b && /hits? than miss|hit than miss|coin toss|fair few misses|one release in/i.test(s)) out.push(`perfect ${a} of ${b} with a mixed-record phrase`);
    if (a > b) out.push(`"${m[0]}" counts more than the whole`);
  }
  if (/All \d+ of his films were hits/.test(s) && /miss(es)? in between|than miss/.test(s)) out.push("contradiction on a perfect record");
  for (const m of s.matchAll(/\b(\d[\d,]*) (film|hit|hero|director|verdict|blockbuster|time|part)(s?)\b/g)) {
    const one = m[1] === "1";
    if (one && m[3]) out.push(`plural at one: "${m[0]}"`);
    if (!one && !m[3]) out.push(`singular at ${m[1]}: "${m[0]}"`);
  }
  if (/\b1 heroes\b|\b(?:[02-9]|\d\d+) hero\b/.test(s)) out.push("hero/heroes plural");
  if (/\b\d*1[123](?:st|nd|rd)\b|\b\d*[02-9]?1(?:nd|rd|th)\b(?<!1[123]th)|\b\d*[02-9]?2(?:st|rd|th)\b(?<!12th)|\b\d*[02-9]?3(?:st|nd|th)\b(?<!13th)/.test(s)) out.push("bad ordinal");
  if (/undefined|null|NaN|\[object/.test(s)) out.push("leaked value");
  if (/ {2}| [.,:;]|\.\.|,,/.test(s)) out.push("spacing or punctuation");
  // Film titles keep their own spelling ('96); the templates themselves use ’ only.
  if (/'/.test(s.replace(/(^|\s)'\d\d\b/g, "$1"))) out.push("straight apostrophe");
  if (/only ranks Telugu heroes/i.test(s)) out.push("false Telugu-only claim");
  out.push(...voiceProblems(stripNames(s)));
  return out;
}

const check = (who: string, lines: string[]) => lines.flatMap((l) => problems(l).map((p) => `${who}: ${p} :: ${l}`));

describe("every generated sentence in the data", () => {
  it("heroes: career, directors, co-stars, standing and why not ranked", async () => {
    const all = await getHeroSummaries();
    expect(all.length).toBeGreaterThan(80);
    const bad: string[] = [];
    for (const h of all) {
      const lines = await heroSentences(h.slug);
      bad.push(...check(h.slug, lines));
      // His own name never shows up as one of his directors ("Vishwak Sen directed him").
      const dirLine = lines[1] ?? "";
      if (new RegExp(`(^|[.:] )${h.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")} (has )?directed him\\b`).test(dirLine)) bad.push(`${h.slug}: names himself as his director :: ${dirLine}`);
    }
    expect(bad).toEqual([]);
  }, 60_000);

  it("directors: blurb and heroes line", async () => {
    const all = await getDirectors();
    expect(all.length).toBeGreaterThan(100);
    const bad: string[] = [];
    for (const d of all) {
      const lines = await directorSentences(d.slug);
      bad.push(...check(d.slug, lines));
      // A perfect record never reads as a mixed one.
      if (d.ranked && d.hits === d.judged && !/Not one miss/.test(lines[0])) bad.push(`${d.slug}: perfect record not called perfect :: ${lines[0]}`);
    }
    expect(bad).toEqual([]);
  }, 60_000);

  it("films: hero × director pairing lines, and the Friday cards", async () => {
    const ledger = await getLedger();
    expect(ledger.films.length).toBeGreaterThan(1000);
    const bad: string[] = [];
    for (const f of ledger.films) bad.push(...check(f.slug, await filmSentences(f.slug)));
    bad.push(...check("friday", await fridaySentences()));
    expect(bad).toEqual([]);
  }, 120_000);

  it("a self-directed film (Cult) reads as the hero directing himself", async () => {
    const ledger = await getLedger();
    const self = ledger.films.filter((f) => f.director?.slug && f.heroes.some((h) => h.slug === f.director!.slug));
    expect(self.length).toBeGreaterThan(0);
    for (const f of self) {
      const lines = await filmSentences(f.slug);
      expect(lines.some((l) => /directed himself here|His own director/.test(l))).toBe(true);
    }
  }, 60_000);
});
