/**
 * Pure helpers for the Friday hub: which Friday a date belongs to, how a fresh read of the sources is merged
 * into the stored entry (editor values win, nothing changes when nothing new came in), and the recovery math.
 * Used by scripts/friday.mts and the page; tested in tests/unit/friday.test.ts.
 */
import type { DayPoint, EditorField, FridayFilm, Money, Ott, Result, Source } from "@/lib/friday/types";
import { RESULTS } from "@/lib/friday/types";

const DAY = 864e5;
const utc = (iso: string) => Date.parse(`${iso}T00:00:00Z`);
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
export const addDays = (d: string, n: number) => iso(utc(d) + n * DAY);
export const daysBetween = (a: string, b: string) => Math.round((utc(b) - utc(a)) / DAY);

/** The Friday of a date's week (weeks run Monday to Sunday): Thursday 24 Dec → Friday 25 Dec, Saturday 14 Nov → Friday 13 Nov. */
export function fridayOf(date: string): string {
  const dow = new Date(utc(date)).getUTCDay(); // 0 Sunday … 6 Saturday
  const monday = addDays(date, -((dow + 6) % 7));
  return addDays(monday, 4);
}

/** Fridays from `from`'s week to `to`'s week, oldest first. */
export function fridaysBetween(from: string, to: string): string[] {
  const out: string[] = [];
  for (let f = fridayOf(from); f <= fridayOf(to); f = addDays(f, 7)) out.push(f);
  return out;
}

/** "55–60", "₹80 crore", "14.86" → a crore range; lakh amounts are converted. Null when it is not an amount. */
export function parseCrore(s: string): { lowCr: number; highCr: number } | null {
  const t = s.replace(/,/g, "").replace(/\s+/g, " ").trim();
  const m = /^(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?)\s*(?:(?:–|-|to)\s*(?:₹)?\s*(\d+(?:\.\d+)?))?\s*(crores?|cr|lakhs?)?$/i.exec(t);
  if (!m) return null;
  const k = m[3] && /^lakh/i.test(m[3]) ? 0.01 : 1;
  const low = Number(m[1]) * k;
  const high = Number(m[2] ?? m[1]) * k;
  if (!(low > 0) || high < low) return null;
  return { lowCr: round2(low), highCr: round2(high) };
}
const round2 = (n: number) => Math.round(n * 100) / 100;

/** What one run of the update read for a film: release-list facts plus whatever its article reported. */
export interface Fetched {
  id: string;
  title: string;
  date: string;
  kind: FridayFilm["kind"];
  language: string | null;
  director: string | null;
  cast: string[];
  wiki: string | null;
  listedBy: Source;
  budget: Money | null;
  dayWise: DayPoint[];
  ott: Ott | null;
}

/** One editor row from lib/data/friday/manual.csv, already checked (a source link is required). */
export type EditorRow =
  | { field: "budget" | "breakEven"; money: Money }
  | { field: "gross"; point: DayPoint }
  | { field: "ott"; ott: Ott }
  | { field: "verdict"; value: Result; source: Source }
  | { field: "kind"; kind: FridayFilm["kind"] }
  | { field: "director"; director: string }
  | { field: "cast"; cast: string[] }
  | { field: "date"; date: string };

export const isResult = (s: string): s is Result => (RESULTS as readonly string[]).includes(s);

/** Same content, ignoring the change stamp: decides whether `updatedAt` moves. */
function sameContent(a: FridayFilm, b: FridayFilm): boolean {
  const strip = (f: FridayFilm) => JSON.stringify({ ...f, updatedAt: "" });
  return strip(a) === strip(b);
}

/**
 * Merges a fresh read (`fetched`, null when the film was not re-read this time) and the editor rows into the
 * stored entry (`prev`). Rules:
 *  - An editor's value always wins, and is remembered in `editor` so a later run never overwrites it.
 *  - A fetched value replaces an older fetched one; when a source goes quiet, the last sourced value stays.
 *  - Day-wise points accumulate across runs (one per report date); an editor point replaces a fetched one on the
 *    same date.
 *  - The verdict and the break-even figure come from editors only: nothing is called automatically.
 *  - `updatedAt` only moves when the content changed, so running the update twice changes nothing.
 */
export function mergeFilm(prev: FridayFilm | undefined, fetched: Fetched | null, rows: EditorRow[], today: string): FridayFilm {
  const base = fetched ?? prev;
  if (!base) throw new Error("mergeFilm needs a stored entry or a fresh read");
  const editor = new Set<EditorField>();
  const pick = <T>(f: T | null | undefined, p: T | null | undefined) => (f !== null && f !== undefined ? f : (p ?? null));

  const out: FridayFilm = {
    id: base.id,
    title: base.title,
    date: base.date,
    kind: base.kind,
    language: base.language,
    director: pick(fetched?.director, prev?.director),
    cast: fetched?.cast.length ? fetched.cast : (prev?.cast ?? []),
    wiki: pick(fetched?.wiki, prev?.wiki),
    listedBy: base.listedBy,
    budget: pick(fetched?.budget, prev && !prev.editor.includes("budget") ? prev.budget : null),
    breakEven: null,
    dayWise: [],
    ott: pick(fetched?.ott, prev && !prev.editor.includes("ott") ? prev.ott : null),
    verdict: null,
    editor: [],
    updatedAt: prev?.updatedAt ?? today,
  };

  // Day-wise: stored fetched points, then this run's fetched points (same date replaces), then editor points.
  const points = new Map<string, DayPoint>();
  const keyOf = (p: DayPoint) => p.date;
  for (const p of prev?.dayWise ?? []) if (!p.editor) points.set(keyOf(p), p);
  for (const p of fetched?.dayWise ?? []) points.set(keyOf(p), p);

  for (const r of rows) {
    switch (r.field) {
      case "budget":
        out.budget = r.money;
        editor.add("budget");
        break;
      case "breakEven":
        out.breakEven = r.money;
        editor.add("breakEven");
        break;
      case "gross":
        points.set(keyOf(r.point), { ...r.point, editor: true });
        break;
      case "ott":
        out.ott = r.ott;
        editor.add("ott");
        break;
      case "verdict":
        out.verdict = { value: r.value, source: r.source };
        editor.add("verdict");
        break;
      case "kind":
        out.kind = r.kind;
        editor.add("kind");
        break;
      case "director":
        out.director = r.director;
        editor.add("director");
        break;
      case "cast":
        out.cast = r.cast;
        editor.add("cast");
        break;
      case "date":
        out.date = r.date;
        editor.add("date");
        break;
    }
  }
  out.dayWise = [...points.values()].sort((a, b) => a.date.localeCompare(b.date) || (a.day ?? 0) - (b.day ?? 0));
  out.editor = [...editor].sort();
  if (prev && sameContent({ ...out, updatedAt: prev.updatedAt }, prev)) return prev;
  out.updatedAt = today;
  return out;
}

/** The latest reported running total, or null. */
export function latestGross(f: Pick<FridayFilm, "dayWise">): DayPoint | null {
  return f.dayWise.length ? f.dayWise.reduce((a, b) => (b.date > a.date || (b.date === a.date && (b.day ?? 0) > (a.day ?? 0)) ? b : a)) : null;
}

/** The opening-day gross, when a report gives day 1. */
export const openingDay = (f: Pick<FridayFilm, "dayWise">) => f.dayWise.find((p) => p.day === 1) ?? null;

export type RecoveryStatus = "unknown" | "early" | "halfway" | "close" | "recovered";
export interface Recovery {
  status: RecoveryStatus;
  /** Gross over target (1 = target reached). Null when either side is missing. */
  ratio: number | null;
  /** Bar fill, 0–100. */
  fill: number;
  /** What the bar is measured against. */
  basis: "break_even" | "budget" | null;
  targetCr: number | null;
  grossCr: number | null;
}

/**
 * How much of its target a film has grossed. The target is the trade's break-even figure when an editor entered
 * one, otherwise the budget (its upper end, so a range never flatters the film). Gross against a budget is not
 * profit, and the page says so.
 */
export function recovery(grossCr: number | null, breakEven: Money | null, budget: Money | null): Recovery {
  const basis = breakEven ? "break_even" : budget ? "budget" : null;
  const targetCr = breakEven ? breakEven.highCr : budget ? budget.highCr : null;
  if (grossCr === null || targetCr === null || !(targetCr > 0)) return { status: "unknown", ratio: null, fill: 0, basis, targetCr, grossCr };
  const ratio = grossCr / targetCr;
  const status: RecoveryStatus = ratio >= 1 ? "recovered" : ratio >= 0.8 ? "close" : ratio >= 0.5 ? "halfway" : "early";
  return { status, ratio, fill: Math.round(Math.min(1, ratio) * 1000) / 10, basis, targetCr, grossCr };
}
