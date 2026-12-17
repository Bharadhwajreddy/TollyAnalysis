import { pct } from "@/components/home2/util";
import type { DBRow, DSort } from "@/lib/director-board";
import type { HDirector } from "@/lib/home/types";

/** The right-hand figure for one sort: header, number, unit, bar width (0–100) and the line under it. */
export interface DirValue<T> {
  h: string;
  n: (d: T) => string;
  u: (d: T) => string;
  w: (d: T) => number;
  sub: (d: T) => string;
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** The figures for the five main sorts (the home table and /directors share them). */
export function mainValues(rows: readonly HDirector[]) {
  const max = (f: (d: HDirector) => number) => Math.max(1, ...rows.map(f));
  const mH = max((d) => d.hits);
  const mG = max((d) => (d.grossN >= 3 ? d.gross : 0));
  const v: Record<"idx" | "gross" | "rate" | "hits" | "form", DirValue<HDirector>> = {
    idx: { h: "Score", n: (d) => d.idx.toFixed(1), u: () => "", w: (d) => d.idx, sub: () => "Director Index" },
    gross: {
      h: "Box office",
      n: (d) => (d.grossN >= 3 ? `₹${Math.round(d.gross).toLocaleString("en-IN")}` : "–"),
      u: (d) => (d.grossN >= 3 ? " cr" : ""),
      w: (d) => (d.grossN >= 3 ? (d.gross / mG) * 100 : 0),
      sub: (d) => (d.grossN >= 3 ? `${d.grossN} films with a figure` : "too few figures"),
    },
    rate: { h: "Hit %", n: (d) => pct(d.rate), u: () => "", w: (d) => d.rate * 100, sub: (d) => `${d.hits} of ${d.judged} ${d.judged === 1 ? "hit" : "hits"}` },
    hits: { h: "Hits", n: (d) => String(d.hits), u: (d) => (d.hits === 1 ? " hit" : " hits"), w: (d) => (d.hits / mH) * 100, sub: (d) => `of ${d.judged} with a verdict` },
    form: { h: "Form", n: (d) => `${d.form}/${d.formN || 5}`, u: () => "", w: (d) => (d.formN ? (d.form / d.formN) * 100 : 0), sub: (d) => `hits in his last ${d.formN || 5}` },
  };
  return v;
}

/** Every sort's figure on /directors. */
export function boardValues(rows: readonly DBRow[], thisYear: number): Record<DSort, DirValue<DBRow>> {
  const main = mainValues(rows) as Record<"idx" | "gross" | "rate" | "hits" | "form", DirValue<DBRow>>;
  const max = (f: (d: DBRow) => number) => Math.max(1, ...rows.map(f));
  const mF = max((d) => d.films);
  const mB = max((d) => d.bb);
  return {
    ...main,
    name: main.idx,
    films: { h: "Films", n: (d) => String(d.films), u: (d) => (d.films === 1 ? " film" : " films"), w: (d) => (d.films / mF) * 100, sub: (d) => `${d.first}–${d.last}` },
    bb: { h: "Blockbusters", n: (d) => String(d.bb), u: () => "", w: (d) => (d.bb / mB) * 100, sub: (d) => (d.bb ? `${plural(d.hits, "hit")} in all` : "none yet") },
    score: {
      h: "Film score",
      n: (d) => (d.score !== null && d.scoreN >= 3 ? String(Math.round(d.score)) : "–"),
      u: () => "",
      w: (d) => (d.score !== null && d.scoreN >= 3 ? d.score : 0),
      sub: (d) => (d.score !== null && d.scoreN >= 3 ? `average of ${d.scoreN} films` : "too few scores"),
    },
    latest: { h: "Latest", n: (d) => d.latest.d.slice(0, 4), u: () => "", w: (d) => ((Number(d.latest.d.slice(0, 4)) - 1999) / (thisYear - 1999)) * 100, sub: (d) => d.latest.t },
  };
}
