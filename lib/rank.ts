/**
 * One definition of a rank for the whole site: competition ranking ("1, 2, 3, 4, 4, 6").
 * Items with the same value share a rank, and the next rank skips the tied places.
 * Every surface that shows a hero's or a film's position (leaderboard, hero page, prev/next arrows, search,
 * compare, Friday and film cards, film pages) reads it from here, so the numbers always agree.
 * Client-safe (no server imports).
 */

export interface Ranked<T> {
  item: T;
  /** 1-based competition rank. */
  rank: number;
  /** True when another item shares this rank. */
  tied: boolean;
}

/**
 * Ranks `items` by `value` (higher is better unless `asc`). Items whose value is null are left out.
 * `key` (optional) folds values before comparing, e.g. rounding to the precision that is shown.
 * Equal ranks are broken by `tie` for the order only (never for the number).
 */
export function competitionRank<T>(
  items: readonly T[],
  value: (x: T) => number | null | undefined,
  { asc = false, key = (v: number) => v, tie }: { asc?: boolean; key?: (v: number) => number; tie?: (a: T, b: T) => number } = {},
): Ranked<T>[] {
  const withV = items.map((item) => ({ item, v: value(item) })).filter((x): x is { item: T; v: number } => x.v !== null && x.v !== undefined && Number.isFinite(x.v));
  withV.sort((a, b) => (asc ? key(a.v) - key(b.v) : key(b.v) - key(a.v)) || (tie ? tie(a.item, b.item) : 0));
  const out: Ranked<T>[] = [];
  withV.forEach((x, i) => {
    const prev = i > 0 ? withV[i - 1] : null;
    const rank = prev && key(prev.v) === key(x.v) ? out[i - 1].rank : i + 1;
    out.push({ item: x.item, rank, tied: false });
  });
  const count = new Map<number, number>();
  for (const r of out) count.set(r.rank, (count.get(r.rank) ?? 0) + 1);
  for (const r of out) r.tied = (count.get(r.rank) ?? 0) > 1;
  return out;
}

/** Rank of one value among others (competition: 1 + how many are strictly better). */
export const rankOf = (v: number, field: readonly number[], asc = false) => 1 + field.filter((x) => (asc ? x < v : x > v)).length;

/** Words for screen readers: "4th, tied". */
export function rankWords(rank: number, tied = false) {
  const s = ["th", "st", "nd", "rd"];
  const v = rank % 100;
  return `${rank}${s[(v - 20) % 10] || s[v] || s[0]}${tied ? ", tied" : ""}`;
}
