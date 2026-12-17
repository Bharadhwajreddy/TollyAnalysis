import "server-only";
import { teluguFilms } from "@/lib/film-rank";
import { getHeroesPage } from "@/lib/heroes/data";
import { getLedger, hasResult } from "@/lib/ledger";
import type { Outcome } from "@/lib/ledger-types";
import { getTollyHero, tollyMeta } from "@/lib/tolly/view";

/**
 * What the site knows and what it is still missing, counted from the same sources every other page reads:
 * - the film ledger (lib/ledger): the films we track, as on the home page and /films;
 * - the Tolly Index results (lib/tolly/view): films scored and provisional, as on /methodology;
 * - the film ranking (lib/film-rank): the Telugu-made films that film pages rank against;
 * - the heroes page (lib/heroes/data): ranked, not ranked yet and from other industries.
 * Nothing here is computed a second way, so every count agrees with the page it comes from.
 */

export interface HeroCoverage {
  slug: string;
  name: string;
  group: "ranked" | "unranked" | "outside";
  films: number;
  scored: number;
  judged: number;
  gross: number;
}

export interface SiteCoverage {
  asOf: string;
  /** Films we track (home page and /films). */
  films: number;
  /** The Tolly Index's own film count and its four states (/methodology shows complete and provisional). */
  index: { total: number; complete: number; provisional: number; incomplete: number; excluded: number };
  /** Why the not-yet-scored films wait: a film can miss more than one thing. */
  waiting: { label: string; n: number }[];
  /** Box-office result per film, on the ticket ramp. */
  outcomes: Record<Outcome, number>;
  judged: number;
  withGross: number;
  withBudgetAndGross: number;
  /** Telugu-made films with a Telugu hero (the universe film pages rank in) and how many of them are scored. */
  telugu: { films: number; scored: number };
  /** `guests`: ranked stars from other industries (they cleared the hand check); `outside`: those still waiting on it. */
  heroes: { ranked: number; guests: number; unranked: number; outside: number; total: number };
  byHero: HeroCoverage[];
}

/** The index's missing-data notes, in plain words (data providers are named only on the sources page). */
function plainMissing(m: string): string {
  if (/rating with/i.test(m)) return "Too few audience ratings so far";
  if (/title/i.test(m)) return "Not yet matched to an audience rating";
  if (/release year/i.test(m)) return "Release year not yet confirmed by a second source";
  if (/release date/i.test(m)) return "Exact release date missing";
  return "Other missing detail";
}

let cached: SiteCoverage | null = null;

export async function getSiteCoverage(): Promise<SiteCoverage> {
  if (cached) return cached;
  const [ledger, telugu, heroesPage] = await Promise.all([getLedger(), teluguFilms(), getHeroesPage()]);
  const films = ledger.films;

  const outcomes = { blockbuster: 0, hit: 0, average: 0, flop: 0, disaster: 0, unknown: 0, recent: 0, ott: 0 } as Record<Outcome, number>;
  for (const f of films) outcomes[f.outcome]++;

  const missing = (tollyMeta as unknown as { missing?: Record<string, number> }).missing ?? {};
  const waitingMap = new Map<string, number>();
  for (const [k, n] of Object.entries(missing)) waitingMap.set(plainMissing(k), (waitingMap.get(plainMissing(k)) ?? 0) + n);

  const row = (h: { s: string; n: string }, group: HeroCoverage["group"]): HeroCoverage => {
    const list = ledger.byHero.get(h.s) ?? [];
    const t = getTollyHero(h.s);
    return {
      slug: h.s,
      name: h.n,
      group,
      films: list.length,
      scored: t?.complete ?? list.filter((f) => f.score !== null).length,
      // Result and gross as the hero's evidence page states them ("20 of 20 films with a reported result").
      judged: t?.career?.judged ?? list.filter(hasResult).length,
      gross: t?.career?.grossFilms ?? list.filter((f) => f.gross !== null).length,
    };
  };

  cached = {
    asOf: tollyMeta.asOf,
    films: films.length,
    index: tollyMeta.films,
    waiting: [...waitingMap].map(([label, n]) => ({ label, n })).sort((a, b) => b.n - a.n),
    outcomes,
    judged: films.filter(hasResult).length,
    withGross: films.filter((f) => f.gross !== null).length,
    withBudgetAndGross: films.filter((f) => f.gross !== null && f.budget !== null).length,
    telugu: { films: telugu.length, scored: telugu.filter((f) => f.score !== null).length },
    heroes: {
      ranked: heroesPage.ranked.length,
      guests: heroesPage.ranked.filter((h) => h.ind !== "telugu").length,
      unranked: heroesPage.unranked.length,
      outside: heroesPage.outside.length,
      total: heroesPage.ranked.length + heroesPage.unranked.length + heroesPage.outside.length,
    },
    byHero: [
      ...heroesPage.ranked.map((h) => row(h, "ranked")),
      ...heroesPage.unranked.map((h) => row(h, "unranked")),
      ...heroesPage.outside.map((h) => row(h, "outside")),
    ],
  };
  return cached;
}
