/**
 * Read side of the Tolly Index for the site: the results computed by scripts/tolly/compute.mts
 * (lib/data/tolly/*.json). Server-only: films.json is ~400 KB.
 */
import filmsData from "@/lib/data/tolly/films.json";
import heroesData from "@/lib/data/tolly/heroes.json";
import { competitionRank } from "@/lib/rank";
import type { HeroCareer, HeroFactorKey } from "@/lib/tolly";

export interface TollyFilmView {
  key: string;
  title: string;
  year: number;
  status: "complete" | "provisional" | "incomplete" | "excluded";
  missing: string[];
  index: number | null;
  rating: number | null;
  reach: number | null;
  stay: number | null;
  confidence: number | null;
}

export interface TollyHeroView {
  slug: string;
  name: string;
  rank: number | null;
  index: number | null;
  band: number | null;
  complete: number;
  judged: number;
  provisional: number;
  qualified: boolean;
  reason: string | null;
  spread: number | null;
  pillars: { rating: number; reach: number; stay: number } | null;
  best: { title: string; year: number; index: number }[];
  missing: { title: string; year: number; missing: string[] }[];
  /** Index from his films alone (equals `index` while fame is off). */
  filmIndex: number | null;
  /** Fame 0–100 from his official followers, when a recent count exists. */
  fame: number | null;
  followers: { total: number; asOf: string } | null;
  /** The five factors of the final index: 0–100 value (null = no data) and share of the index in %. */
  factors: Record<HeroFactorKey, { value: number | null; share: number }> | null;
  career: Omit<HeroCareer, "slug"> | null;
  followersPending: boolean;
  /** A star from another industry held out of the ranking until his Telugu box-office verdicts are checked by hand. */
  heldBack: boolean;
}

export interface TollyMeta {
  version: string;
  asOf: string;
  films: { total: number; complete: number; provisional: number; incomplete: number; excluded: number };
  heroes: { total: number; qualified: number };
  weights: { rating: number; reach: number; stay: number; voice: number };
  /** Fame joins the hero index only when every ranked hero has a recent follower count. */
  fame: { weight: number; applied: boolean; missing: number };
  /** Weights of the hero factors, out of 100. */
  heroWeights: Record<HeroFactorKey, number>;
}

type RawFilm = (typeof filmsData.films)[number] & { aliases?: string[] };

/** The index before rounding: the share-weighted mean of his factors (falls back to the shown index). */
function precise(h: { index: number | null; factors?: Record<string, { value: number | null; share: number }> | null }): number {
  let t = 0;
  let w = 0;
  for (const f of Object.values(h.factors ?? {})) {
    if (f.value === null) continue;
    t += f.value * f.share;
    w += f.share;
  }
  return w > 0 ? t / w : (h.index ?? 0);
}

export const tollyMeta: TollyMeta = {
  version: filmsData.meta.version,
  asOf: filmsData.meta.asOf,
  films: filmsData.meta.films,
  heroes: heroesData.meta.heroes,
  weights: filmsData.meta.weights,
  heroWeights: (heroesData.meta as { heroWeights?: TollyMeta["heroWeights"] }).heroWeights as TollyMeta["heroWeights"],
  fame: (heroesData.meta as { fame?: TollyMeta["fame"] }).fame ?? { weight: 0.15, applied: false, missing: heroesData.meta.heroes.qualified },
};

const filmByKey = new Map<string, TollyFilmView>();
for (const f of filmsData.films as RawFilm[]) {
  const view: TollyFilmView = {
    key: f.key,
    title: f.title,
    year: f.year,
    status: f.status as TollyFilmView["status"],
    missing: f.missing,
    index: f.index,
    rating: f.pillars.rating,
    reach: f.pillars.reach,
    stay: f.pillars.stay,
    confidence: f.confidence,
  };
  filmByKey.set(f.key, view);
  for (const a of f.aliases ?? []) filmByKey.set(a, view);
}

const heroes: TollyHeroView[] = (() => {
  const all = heroesData.heroes.map((h) => ({
    slug: h.slug,
    name: h.name,
    rank: null as number | null,
    index: h.index,
    band: h.band,
    complete: h.complete,
    judged: h.judged,
    provisional: h.provisional,
    qualified: h.qualified,
    reason: h.reason,
    spread: h.spread,
    pillars: h.pillars,
    best: h.best,
    missing: h.missing,
    filmIndex: (h as { filmIndex?: number | null }).filmIndex ?? h.index,
    fame: (h as { fame?: number | null }).fame ?? null,
    followers: (h as { followers?: { total: number; asOf: string } | null }).followers ?? null,
    factors: (h as { factors?: TollyHeroView["factors"] }).factors ?? null,
    career: (h as { career?: TollyHeroView["career"] }).career ?? null,
    followersPending: !!(h as { followersPending?: boolean }).followersPending,
    heldBack: !!(h as { heldBack?: boolean }).heldBack,
  }));
  // One rank every page shows. Two heroes level on the one-decimal index are split by the unrounded
  // index (worked out from his factors); only a dead heat at full precision shares a place.
  for (const r of competitionRank(all, (h) => (h.index === null ? null : h.index + precise(h) / 1e4))) r.item.rank = r.rank;
  return all;
})();

/** Film result by filmography key (merged spelling variants resolve to the same film). */
export function getTollyFilm(key: string): TollyFilmView | null {
  return filmByKey.get(key) ?? null;
}

export function getTollyHero(slug: string): TollyHeroView | null {
  return heroes.find((h) => h.slug === slug) ?? null;
}

/** Ranked heroes best first, then the heroes not ranked yet (most complete films first). */
export function getTollyRanking(): { ranked: TollyHeroView[]; unranked: TollyHeroView[] } {
  return {
    ranked: heroes.filter((h) => h.rank !== null).sort((a, b) => (a.rank as number) - (b.rank as number) || a.name.localeCompare(b.name)),
    unranked: heroes.filter((h) => h.rank === null).sort((a, b) => b.complete / Math.max(1, b.judged) - a.complete / Math.max(1, a.judged) || b.complete - a.complete),
  };
}

/** Best Tolly-Index films overall (complete films only). */
export function getTopTollyFilms(n: number): (TollyFilmView & { heroes: string[] })[] {
  return (filmsData.films as RawFilm[])
    .filter((f) => f.status === "complete" && f.index !== null)
    .sort((a, b) => (b.index as number) - (a.index as number))
    .slice(0, n)
    .map((f) => ({ ...(filmByKey.get(f.key) as TollyFilmView), heroes: f.heroes }));
}

