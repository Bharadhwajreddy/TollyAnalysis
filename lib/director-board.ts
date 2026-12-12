/**
 * The /directors board: which ranked directors to show and in what order, from the URL's search params.
 * Client-safe (no server imports): the page parses the params on the server, the board filters and sorts in the
 * browser, and both read the same rules from here. Unit tests: tests/unit/director-board.test.ts.
 */
import { competitionRank } from "@/lib/rank";
import type { HDirector } from "@/lib/home/types";

/** A ranked director with what the filters and sorts need on top of the scorecard row. */
export interface DBRow extends HDirector {
  /** Blockbusters. */
  bb: number;
  /** Average film score (0–100) over his films that have one, and how many that is. */
  score: number | null;
  scoreN: number;
  /** His latest release: date (yyyy-mm-dd, or the year's middle when only the year is known), title, slug. */
  latest: { d: string; t: string; s: string | null };
  /** Every hero he has worked with: slug, films together, hits together. */
  with: [string, number, number][];
}

export const SORTS = [
  { k: "rate", label: "Hit rate" },
  { k: "hits", label: "Hits" },
  { k: "films", label: "Films" },
  { k: "bb", label: "Blockbusters" },
  { k: "gross", label: "Box office" },
  { k: "score", label: "Film score" },
  { k: "latest", label: "Latest" },
  { k: "name", label: "Name" },
] as const;
export type DSort = (typeof SORTS)[number]["k"];

export const ERAS = [
  { k: "", label: "All" },
  { k: "now", label: "Working now" },
  { k: "new", label: "Debut 2010+" },
  { k: "old", label: "Debut 2000s" },
] as const;
export type DEra = (typeof ERAS)[number]["k"];

export const RATES = [
  { k: "", label: "Any" },
  { k: "75", label: "75%+" },
  { k: "50", label: "50–74%" },
  { k: "lt50", label: "Under 50%" },
] as const;
export type DRate = (typeof RATES)[number]["k"];

export const FILMS = [
  { k: "", label: "Any" },
  { k: "5", label: "5+" },
  { k: "8", label: "8+" },
  { k: "12", label: "12+" },
] as const;
export type DFilms = (typeof FILMS)[number]["k"];

export interface DBState {
  sort: DSort;
  q: string;
  era: DEra;
  rate: DRate;
  films: DFilms;
  bb: boolean;
  hero: string;
}

export const DEFAULT_STATE: DBState = { sort: "rate", q: "", era: "", rate: "", films: "", bb: false, hero: "" };

/** A director is "working now" when his latest release is from this year or the two before it. */
export const nowFrom = (thisYear: number) => thisYear - 2;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const pick = <T extends string>(list: readonly { k: T }[], v: string): T => (list.find((o) => o.k === v)?.k ?? list[0].k) as T;

/** Search params → state. Unknown values fall back to the default, so an old or hand-typed link still opens. */
export function parseState(sp: Record<string, string | string[] | undefined> | URLSearchParams): DBState {
  const get = (k: string) => (sp instanceof URLSearchParams ? (sp.get(k) ?? "") : one(sp[k]));
  return {
    sort: pick(SORTS, get("sort")),
    q: get("q").slice(0, 60),
    era: pick(ERAS, get("era")),
    rate: pick(RATES, get("rate")),
    films: pick(FILMS, get("films")),
    bb: get("bb") === "1",
    hero: /^[a-z0-9-]{1,60}$/.test(get("hero")) ? get("hero") : "",
  };
}

/** State → query string (defaults left out, fixed order), "" for the default view. */
export function stateQuery(s: DBState): string {
  const p = new URLSearchParams();
  if (s.sort !== "rate") p.set("sort", s.sort);
  if (s.era) p.set("era", s.era);
  if (s.rate) p.set("rate", s.rate);
  if (s.films) p.set("films", s.films);
  if (s.bb) p.set("bb", "1");
  if (s.hero) p.set("hero", s.hero);
  if (s.q.trim()) p.set("q", s.q.trim());
  const q = p.toString();
  return q ? `?${q}` : "";
}

/** How many filters (search included) narrow the list. */
export const activeCount = (s: DBState) => [s.era, s.rate, s.films, s.bb, s.hero, s.q.trim()].filter(Boolean).length;

/** Folds a name for search ("S.S." finds "S. S."). */
export const fold = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");

type Test = (d: DBRow) => boolean;

/** One test per filter, so the option counts can leave their own filter out. */
export function tests(s: DBState, thisYear: number): Record<"q" | "era" | "rate" | "films" | "bb" | "hero", Test> {
  const q = fold(s.q);
  return {
    q: (d) => !q || fold(d.n).includes(q),
    era: (d) => (s.era === "now" ? d.last >= nowFrom(thisYear) : s.era === "new" ? d.first >= 2010 : s.era === "old" ? d.first < 2010 : true),
    rate: (d) => {
      const r = Math.round(d.rate * 100);
      return s.rate === "75" ? r >= 75 : s.rate === "50" ? r >= 50 && r < 75 : s.rate === "lt50" ? r < 50 : true;
    },
    films: (d) => !s.films || d.films >= Number(s.films),
    bb: (d) => !s.bb || d.bb > 0,
    hero: (d) => !s.hero || d.with.some(([h]) => h === s.hero),
  };
}

export function filterRows(rows: readonly DBRow[], s: DBState, thisYear: number) {
  const t = Object.values(tests(s, thisYear));
  return rows.filter((d) => t.every((f) => f(d)));
}

/** How many directors each option of one filter would leave, with every other filter as it is. */
export function optionCounts<K extends "era" | "rate" | "films">(rows: readonly DBRow[], s: DBState, thisYear: number, key: K, options: readonly { k: DBState[K] }[]) {
  return Object.fromEntries(options.map((o) => [o.k, filterRows(rows, { ...s, [key]: o.k }, thisYear).length])) as Record<string, number>;
}

/** yyyymmdd as a number, so the latest release can be ranked. */
const dayNum = (d: string) => Number(d.replaceAll("-", ""));

/** The number each sort ranks by (null: not enough to rank on it; such rows go last, without a rank). */
export const SORT_VALUE: Record<Exclude<DSort, "rate" | "name">, (d: DBRow) => number | null> = {
  hits: (d) => d.hits,
  films: (d) => d.films,
  bb: (d) => d.bb,
  gross: (d) => (d.grossN >= 3 ? Math.round(d.gross) : null),
  score: (d) => (d.score !== null && d.scoreN >= 3 ? Math.round(d.score) : null),
  latest: (d) => dayNum(d.latest.d),
};

/**
 * Every ranked director in the order of one sort, each with his rank on it (lib/rank: ties share a number).
 * Hit rate is the site's own ranking (its tie-breaks leave no ties). By name, the rank shown is still his place by
 * hit rate. Ranks are always out of the whole table, so a filtered view keeps each director's real place.
 */
export function sortRows(rows: readonly DBRow[], sort: DSort): { d: DBRow; rank: number | null; tied: boolean }[] {
  const site = [...rows].sort((a, b) => a.rank - b.rank);
  if (sort === "rate") return site.map((d) => ({ d, rank: d.rank, tied: false }));
  if (sort === "name") return [...rows].sort((a, b) => a.n.localeCompare(b.n)).map((d) => ({ d, rank: d.rank, tied: false }));
  const ranked = competitionRank(site, SORT_VALUE[sort], { tie: (a, b) => a.rank - b.rank });
  const seen = new Set(ranked.map((r) => r.item.s));
  return [...ranked.map((r) => ({ d: r.item, rank: r.rank, tied: r.tied })), ...site.filter((d) => !seen.has(d.s)).map((d) => ({ d, rank: null, tied: false }))];
}
