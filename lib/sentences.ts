import "server-only";
import { heroParts } from "@/components/tolly/tolly-parts";
import { compactCount } from "@/lib/data/real/hero-facts";
import { getDirectors } from "@/lib/directors";
import { groupOf, plainReason, statsOf } from "@/lib/heroes/data";
import { getHomeData } from "@/lib/home/data";
import { getLedger, isHit, countsInRate, longestStreak, type FilmAtom, type Ledger } from "@/lib/ledger";
import { getHeroSummaries } from "@/lib/ledger-rows";
import { getTollyHero, getTollyRanking } from "@/lib/tolly/view";
import { directorBlurb, directorHeroesLine, heroCareerLine, heroCostarsLine, heroDirectorsLine, heroStandingLine, pairingLine } from "@/lib/voice";
import { MIN_JUDGED } from "@/lib/directors";

/**
 * The inputs every generated sentence is written from, in one place, so the pages and the unit tests that sweep
 * every hero, director and film (tests/unit/voice-sweep.test.ts) read exactly the same numbers.
 */

export interface Partner {
  key: string;
  slug: string | null;
  name: string;
  films: FilmAtom[];
}

/** A hero's directors (most films first) and the heroes who shared the lead with him. */
export function heroPartners(slug: string, films: FilmAtom[]): { directors: Partner[]; costars: Partner[] } {
  const dirMap = new Map<string, Partner>();
  for (const f of films) {
    if (!f.director) continue;
    const k = f.director.slug ?? f.director.name;
    const e = dirMap.get(k) ?? { key: k, slug: f.director.slug, name: f.director.name, films: [] };
    e.films.push(f);
    dirMap.set(k, e);
  }
  const hitsOf = (fs: FilmAtom[]) => fs.filter(isHit).length;
  const directors = [...dirMap.values()].sort((a, b) => b.films.length - a.films.length || hitsOf(b.films) - hitsOf(a.films) || a.films[0].year - b.films[0].year);
  const coMap = new Map<string, Partner>();
  for (const f of films)
    for (const h of f.heroes) {
      if (h.slug === slug) continue;
      const e = coMap.get(h.slug) ?? { key: h.slug, slug: h.slug, name: h.name, films: [] };
      e.films.push(f);
      coMap.set(h.slug, e);
    }
  const costars = [...coMap.values()].sort((a, b) => b.films.length - a.films.length || a.name.localeCompare(b.name));
  return { directors, costars };
}

/** A director's Telugu films since 2000, from the same ledger every page uses. */
export const directorTeluguFilms = (ledger: Ledger, slug: string) => (ledger.byDirector.get(slug) ?? []).filter((f) => f.language === "te" && f.year >= 2000);

/** The heroes a director worked with, most films first. */
export function directorHeroes(films: FilmAtom[]) {
  const byHero = new Map<string, { s: string; n: string; films: FilmAtom[] }>();
  for (const f of films) for (const h of f.heroes) byHero.set(h.slug, { s: h.slug, n: h.name, films: [...(byHero.get(h.slug)?.films ?? []), f] });
  return [...byHero.values()]
    .map((h) => ({ ...h, judged: h.films.filter(countsInRate).length, hits: h.films.filter(isHit).length }))
    .sort((a, b) => b.films.length - a.films.length || b.hits - a.hits || a.n.localeCompare(b.n));
}

/** Each hero × director pairing's whole record, the film itself included (film page). */
export function filmPairs(f: FilmAtom, dirSlug: string | null, ledger: Ledger) {
  if (!dirSlug) return [];
  return f.heroes.map((h) => {
    const together = (ledger.byHero.get(h.slug) ?? []).filter((x) => x.director?.slug === dirSlug);
    const j = together.filter(countsInRate);
    return { h, films: together, hits: j.filter(isHit).length, judged: j.length, nth: together.findIndex((x) => x.slug === f.slug) + 1 || together.length };
  });
}

/* ── For the sweep tests: every sentence a page would print, by page. ── */

export async function heroSentences(slug: string): Promise<string[]> {
  const [summaries, ledger] = await Promise.all([getHeroSummaries(), getLedger()]);
  const me = summaries.find((s) => s.slug === slug);
  if (!me) return [];
  const films = ledger.byHero.get(slug) ?? [];
  const st = statsOf(me, films);
  const ranked = getTollyRanking().ranked;
  const tolly = getTollyHero(slug);
  const isRanked = groupOf(me) === "ranked" && tolly?.rank != null && tolly.index != null;
  const parts = isRanked && tolly ? heroParts(tolly, ranked, compactCount) : [];
  const { directors, costars } = heroPartners(slug, films);
  const out = [heroCareerLine({ hits: st.hits, judged: st.judged, streak: longestStreak(films) }), heroDirectorsLine(directors, { slug, name: me.name }), heroCostarsLine(costars)];
  if (isRanked) out.push(heroStandingLine(parts, ranked.length - 1));
  else out.push(plainReason(me));
  return out.filter(Boolean);
}

export async function directorSentences(slug: string): Promise<string[]> {
  const [all, ledger] = await Promise.all([getDirectors(), getLedger()]);
  const d = all.find((x) => x.slug === slug);
  if (!d) return [];
  const rankedCount = all.filter((x) => x.ranked).length;
  const films = directorTeluguFilms(ledger, slug);
  const judged = films.filter(countsInRate);
  const hits = judged.filter(isHit).length;
  const heroes = directorHeroes(films);
  const blockbusters = judged.filter((f) => f.outcome === "blockbuster").length;
  return [
    directorBlurb({ ranked: d.ranked, rank: d.rank ?? null, rankedCount, hits, judged: d.ranked ? judged.length : d.judged, minJudged: MIN_JUDGED, films: films.length, heroes: heroes.length, blockbusters }),
    directorHeroesLine(heroes, slug),
  ].filter(Boolean);
}

export async function filmSentences(slug: string): Promise<string[]> {
  const ledger = await getLedger();
  const f = ledger.bySlug.get(slug);
  if (!f) return [];
  const dirs = await getDirectors();
  const dir = f.director?.slug ? (dirs.find((d) => d.slug === f.director!.slug) ?? null) : null;
  return filmPairs(f, dir?.slug ?? null, ledger).map((p) => {
    const l = pairingLine({ hero: p.h.name, director: dir?.name ?? f.director?.name ?? "", self: p.h.slug === dir?.slug, films: p.films.length, hits: p.hits, judged: p.judged, withThis: true, nth: p.nth });
    return `${l.lead} ${l.rest}`;
  });
}

/** The Friday cards' pairing lines (earlier films only), for every upcoming film on the home page. */
export async function fridaySentences(): Promise<string[]> {
  const { friday } = await getHomeData();
  const out: string[] = [];
  for (const f of friday.films) {
    const dir = f.dir ? friday.directors[f.dir] : undefined;
    if (!dir?.s) continue;
    for (const hs of f.heroes) {
      const h = friday.heroes[hs];
      if (!h) continue;
      const p = f.pairs.find((x) => x.hero === hs);
      const l = pairingLine({ hero: h.n, director: dir.n, self: hs === dir.s, films: p?.films ?? 0, hits: p?.hits ?? 0, judged: p?.judged ?? 0, withThis: false });
      out.push(`${l.lead} ${l.rest}`);
    }
  }
  return out;
}
