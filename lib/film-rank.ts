import "server-only";
import { getLedger, type FilmAtom } from "@/lib/ledger";
import { getHeroSummaries } from "@/lib/ledger-rows";
import { competitionRank } from "@/lib/rank";

/**
 * Film ranks, one definition for the home "Films" lists and every film page.
 *
 * Universe: Telugu-made films (made in Telugu, not dubbed) with at least one Telugu hero we track as a lead.
 * The data files a few Tamil films under Telugu heroes' names, so "Telugu" alone is not enough.
 * Ranks are competition ranks on the film score (ties share a place), from lib/rank.
 */
export const FILM_SCOPE = "Telugu films";

export interface FilmRank {
  /** Rank among all scored Telugu-made films, or null when the film is outside the universe or unscored. */
  rank: number | null;
  tied: boolean;
  /** Scored films in the universe. */
  of: number;
  /** Rank among the scored Telugu-made films of the same year. */
  yearRank: number | null;
  yearOf: number;
  /** True when the film is in the universe (Telugu-made with a Telugu lead). */
  telugu: boolean;
}

interface Universe {
  films: FilmAtom[];
  all: Map<string, { rank: number; tied: boolean }>;
  byYear: Map<number, FilmAtom[]>;
  yearRank: Map<string, number>;
}

let cached: Universe | null = null;

/** The Telugu-made films (scored or not), in ledger order. */
export async function teluguFilms(): Promise<FilmAtom[]> {
  return (await universe()).films;
}

async function universe(): Promise<Universe> {
  if (cached) return cached;
  const [ledger, summaries] = await Promise.all([getLedger(), getHeroSummaries()]);
  const teluguHero = new Set(summaries.filter((s) => s.industry === "telugu").map((s) => s.slug));
  const films = ledger.films.filter((f) => f.language === "te" && !f.dubbed && f.heroes.some((h) => teluguHero.has(h.slug)));
  const byTitle = (a: FilmAtom, b: FilmAtom) => a.title.localeCompare(b.title);
  const all = new Map(competitionRank(films, (f) => f.score, { tie: byTitle }).map((r) => [r.item.slug, { rank: r.rank, tied: r.tied }]));
  const byYear = new Map<number, FilmAtom[]>();
  const yearRank = new Map<string, number>();
  for (const f of films) byYear.set(f.year, [...(byYear.get(f.year) ?? []), f]);
  for (const [y, list] of byYear) {
    const ranked = competitionRank(list, (f) => f.score, { tie: byTitle });
    byYear.set(
      y,
      ranked.map((r) => r.item),
    );
    for (const r of ranked) yearRank.set(r.item.slug, r.rank);
  }
  cached = { films, all, byYear, yearRank };
  return cached;
}

/** Best scored Telugu-made films first (the home "Most loved" list is the top of this). */
export async function lovedFilms(): Promise<FilmAtom[]> {
  const u = await universe();
  return u.films.filter((f) => u.all.has(f.slug)).sort((a, b) => u.all.get(a.slug)!.rank - u.all.get(b.slug)!.rank || a.title.localeCompare(b.title));
}

/** Scored Telugu-made films of one year, best first ("Best of {year}"). */
export async function bestOfYear(year: number): Promise<FilmAtom[]> {
  return (await universe()).byYear.get(year) ?? [];
}

/** A film's place, on the same terms as the home lists. */
export async function filmRank(slug: string): Promise<FilmRank> {
  const u = await universe();
  const f = u.films.find((x) => x.slug === slug);
  const r = u.all.get(slug);
  const year = f ? (u.byYear.get(f.year) ?? []) : [];
  return {
    rank: r?.rank ?? null,
    tied: r?.tied ?? false,
    of: u.all.size,
    yearRank: u.yearRank.get(slug) ?? null,
    yearOf: year.length,
    telugu: !!f,
  };
}
