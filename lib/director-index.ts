/**
 * Director Index (0–100): the Tolly Index idea for the men behind the camera. Client-safe and pure, so the
 * methodology page can print the recipe and tests/unit/director-index.test.ts can check it.
 *
 * Five factors, each 0–100, scaled the same way as the heroes' factors (lib/tolly/index.ts):
 * - rates are pulled toward the typical ranked director (pseudo-films at the pooled hit rate), so 4 hits from
 *   4 films is not a clean 100;
 * - counts and money are percentile ranks among the ranked directors (ties share the average rank);
 * - a factor a director has no data for (box office with fewer than 3 reported grosses) is left out and the
 *   other weights are scaled up to fill its place.
 *   index = Σ weight × factor ÷ Σ weight (over the factors he has)
 * Ties: the unrounded index first, then more films with a verdict, more hits, bigger total box office, name.
 */
import { blendedRate, percentileRanks, round } from "@/lib/tolly/index";

export const DIRECTOR_SUCCESS_PRIOR = 5;
export const DIRECTOR_RECENT_PRIOR = 2;
export const DIRECTOR_MIN_GROSS_FILMS = 3;
/** His last few films with a verdict, for recent form. */
export const DIRECTOR_RECENT_FILMS = 5;

export const DIRECTOR_FACTORS = [
  { key: "success", label: "Hit rate", weight: 35, how: `Hits out of films with a verdict, plus ${DIRECTOR_SUCCESS_PRIOR} extra films at the usual rate so one lucky start can’t top it` },
  { key: "hits", label: "Hits", weight: 20, how: "Hits, super hits and blockbusters, as a percentile among ranked directors" },
  { key: "gross", label: "Box office", weight: 20, how: `Total reported worldwide gross, as a percentile. Needs ${DIRECTOR_MIN_GROSS_FILMS} films with a figure` },
  { key: "safe", label: "Consistency", weight: 15, how: "How many of his films with a verdict stayed away from flop, as a percentile" },
  { key: "recent", label: "Recent form", weight: 10, how: `Hit rate of his last ${DIRECTOR_RECENT_FILMS} films with a verdict, plus ${DIRECTOR_RECENT_PRIOR} extra films at the usual rate` },
] as const;
export type DirectorFactorKey = (typeof DIRECTOR_FACTORS)[number]["key"];
export const DIRECTOR_WEIGHTS = Object.fromEntries(DIRECTOR_FACTORS.map((f) => [f.key, f.weight])) as Record<DirectorFactorKey, number>;

/** What the index needs from one ranked director. */
export interface DirectorIndexInput {
  slug: string;
  name: string;
  judged: number;
  hits: number;
  /** Flops and disasters among the films with a verdict. */
  flops: number;
  /** His last DIRECTOR_RECENT_FILMS films with a verdict, and hits among them. */
  recentJudged: number;
  recentHits: number;
  totalGross: number;
  grossFilms: number;
}

export interface DirectorIndexResult {
  slug: string;
  /** One decimal, as shown. */
  index: number;
  /** Unrounded, for ranking. */
  exact: number;
  rank: number;
  factors: Record<DirectorFactorKey, number | null>;
}

/** Scores and ranks every director given (call it with the ranked ones only). Best first. */
export function directorIndex(list: readonly DirectorIndexInput[]): DirectorIndexResult[] {
  if (!list.length) return [];
  const judgedAll = list.reduce((a, d) => a + d.judged, 0);
  const prior = judgedAll ? list.reduce((a, d) => a + d.hits, 0) / judgedAll : 0.5;
  const pct = (pick: (d: DirectorIndexInput) => number | null) => {
    const m = new Map<string, number>();
    for (const d of list) {
      const v = pick(d);
      if (v !== null) m.set(d.slug, v);
    }
    return percentileRanks(m);
  };
  const hitsP = pct((d) => d.hits);
  const grossP = pct((d) => (d.grossFilms >= DIRECTOR_MIN_GROSS_FILMS ? d.totalGross : null));
  const safeP = pct((d) => (d.judged ? 1 - d.flops / d.judged : null));

  const scored = list.map((d) => {
    const factors: Record<DirectorFactorKey, number | null> = {
      success: blendedRate(d.hits, d.judged, prior, DIRECTOR_SUCCESS_PRIOR),
      hits: hitsP.get(d.slug) ?? null,
      gross: grossP.get(d.slug) ?? null,
      safe: safeP.get(d.slug) ?? null,
      recent: blendedRate(d.recentHits, d.recentJudged, prior, DIRECTOR_RECENT_PRIOR),
    };
    const keys = DIRECTOR_FACTORS.map((f) => f.key).filter((k) => factors[k] !== null);
    const w = keys.reduce((a, k) => a + DIRECTOR_WEIGHTS[k], 0);
    const exact = w ? keys.reduce((a, k) => a + DIRECTOR_WEIGHTS[k] * (factors[k] as number), 0) / w : 0;
    return { d, exact, factors };
  });
  scored.sort((a, b) => b.exact - a.exact || b.d.judged - a.d.judged || b.d.hits - a.d.hits || b.d.totalGross - a.d.totalGross || a.d.name.localeCompare(b.d.name));
  return scored.map((x, i) => ({ slug: x.d.slug, index: round(x.exact), exact: x.exact, rank: i + 1, factors: x.factors }));
}
