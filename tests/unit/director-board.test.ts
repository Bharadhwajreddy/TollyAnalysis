import { describe, expect, it } from "vitest";
import { DEFAULT_STATE, MAIN_SORTS, activeCount, filterRows, optionCounts, parseState, sortRows, stateQuery, ERAS, type DBRow, type DSort } from "@/lib/director-board";

const row = (s: string, o: Partial<DBRow>): DBRow => ({
  s,
  n: s.toUpperCase(),
  img: null,
  rank: 1,
  idx: 50,
  form: 2,
  formN: 5,
  films: 5,
  judged: 5,
  hits: 3,
  rate: 0.6,
  gross: 0,
  grossN: 0,
  biggest: null,
  last5: [],
  heroes: [],
  first: 2005,
  last: 2015,
  bb: 0,
  score: 60,
  scoreN: 5,
  latest: { d: "2015-07-01", t: "Film", s: null },
  with: [],
  ...o,
});

const rows = [
  row("a", { rank: 1, rate: 1, hits: 12, films: 12, judged: 12, bb: 4, gross: 4000, grossN: 6, first: 2001, last: 2022, latest: { d: "2022-03-25", t: "RRR", s: "rrr" }, with: [["jr-ntr", 4, 4]] }),
  row("b", { rank: 2, rate: 1, hits: 9, films: 9, judged: 9, bb: 1, gross: 1266, grossN: 8, first: 2015, last: 2026, latest: { d: "2026-01-12", t: "New", s: null }, with: [["venkatesh", 3, 3]] }),
  row("c", { rank: 3, rate: 0.57, hits: 16, films: 28, judged: 28, bb: 6, gross: 426, grossN: 9, first: 2000, last: 2024, score: 62, latest: { d: "2024-08-15", t: "Double", s: null }, with: [["jr-ntr", 1, 1]] }),
  row("d", { rank: 4, rate: 0.25, hits: 1, films: 4, judged: 4, gross: 10, grossN: 1, score: null, scoreN: 0, first: 2011, last: 2021 }),
];

describe("director board: URL state", () => {
  it("parses search params, falling back to defaults for anything unknown", () => {
    expect(parseState({})).toEqual(DEFAULT_STATE);
    expect(parseState({ sort: "gross", era: "now", rate: "75", films: "7", bb: "1", hero: "jr-ntr", q: "raja" })).toEqual({ sort: "gross", era: "now", rate: "75", films: "7", bb: true, hero: "jr-ntr", q: "raja" });
    expect(parseState({ sort: "nope", era: "1990", rate: "99", films: "3", bb: "yes", hero: "<script>" })).toEqual(DEFAULT_STATE);
    expect(parseState(new URLSearchParams("sort=name&sort=hits"))).toMatchObject({ sort: "name" });
    expect(parseState({ sort: ["films", "hits"] })).toMatchObject({ sort: "films" });
  });

  it("writes a short, stable query and round-trips", () => {
    expect(stateQuery(DEFAULT_STATE)).toBe("");
    const s = { ...DEFAULT_STATE, sort: "bb" as const, era: "new" as const, bb: true, q: " puri " };
    expect(stateQuery(s)).toBe("?sort=bb&era=new&bb=1&q=puri");
    expect(parseState(new URLSearchParams(stateQuery(s)))).toEqual({ ...s, q: "puri" });
    expect(activeCount(s)).toBe(3);
    expect(activeCount({ ...DEFAULT_STATE, sort: "name" })).toBe(0);
  });
});

describe("director board: filters", () => {
  const f = (o: Partial<typeof DEFAULT_STATE>) => filterRows(rows, { ...DEFAULT_STATE, ...o }, 2026).map((d) => d.s);
  it("career: working now is a release in the last three years; debut splits at 2010", () => {
    expect(f({ era: "now" })).toEqual(["b", "c"]);
    expect(f({ era: "new" })).toEqual(["b", "d"]);
    expect(f({ era: "old" })).toEqual(["a", "c"]);
  });
  it("hit rate bands use the rounded percentage shown", () => {
    expect(f({ rate: "75" })).toEqual(["a", "b"]);
    expect(f({ rate: "50" })).toEqual(["c"]);
    expect(f({ rate: "lt50" })).toEqual(["d"]);
  });
  it("films, blockbusters, hero and name search combine", () => {
    expect(f({ films: "10" })).toEqual(["a", "c"]);
    expect(f({ films: "7" })).toEqual(["a", "b", "c"]);
    expect(f({ bb: true, hero: "jr-ntr" })).toEqual(["a", "c"]);
    expect(f({ hero: "jr-ntr", films: "5", era: "now" })).toEqual(["c"]);
    expect(f({ q: "b" })).toEqual(["b"]);
    expect(f({ q: "zzz" })).toEqual([]);
  });
  it("option counts leave their own filter out", () => {
    const c = optionCounts(rows, { ...DEFAULT_STATE, era: "now", rate: "75" }, 2026, "era", ERAS);
    expect(c).toEqual({ "": 2, now: 1, new: 1, old: 1 });
  });
});

describe("director board: sorts and ranks", () => {
  const order = (k: DSort) => sortRows(rows, k).map((x) => [x.d.s, x.rank]);
  it("the Director Index is the site's own rank, and the default", () => {
    expect(DEFAULT_STATE.sort).toBe("idx");
    expect(order("idx")).toEqual([["a", 1], ["b", 2], ["c", 3], ["d", 4]]);
  });
  it("the main sorts match the heroes' leaderboard tabs", () => expect(MAIN_SORTS.map((o) => o.label)).toEqual(["Director Index", "Box office", "Hit %", "Hits", "Form"]));
  it("hit rate keeps its old tie-breaks: more verdicts, then more hits, so nobody shares a place", () => {
    // a and b are both 100%: a has more films with a verdict.
    expect(order("rate")).toEqual([["a", 1], ["b", 2], ["c", 3], ["d", 4]]);
    const swapped = rows.map((d) => (d.s === "a" ? { ...d, rank: 2 } : d.s === "b" ? { ...d, rank: 1 } : d));
    expect(sortRows(swapped, "rate").map((x) => x.d.s)).toEqual(["a", "b", "c", "d"]);
  });
  it("form ranks the hits in the last five", () => {
    const f = rows.map((d, i) => ({ ...d, form: [5, 3, 3, 0][i], formN: [5, 5, 5, 0][i] }));
    expect(sortRows(f, "form").map((x) => [x.d.s, x.rank])).toEqual([["a", 1], ["b", 2], ["c", 2], ["d", null]]);
  });
  it("other sorts use competition ranks; rows with too little to rank go last without a number", () => {
    expect(order("hits")).toEqual([["c", 1], ["a", 2], ["b", 3], ["d", 4]]);
    expect(order("gross")).toEqual([["a", 1], ["b", 2], ["c", 3], ["d", null]]);
    expect(order("score")).toEqual([["c", 1], ["a", 2], ["b", 2], ["d", null]]);
    expect(sortRows(rows, "score").find((x) => x.d.s === "a")?.tied).toBe(true);
    expect(order("latest")).toEqual([["b", 1], ["c", 2], ["a", 3], ["d", 4]]);
  });
  it("by name, A to Z, with each director's place on the Director Index", () => expect(order("name")).toEqual([["a", 1], ["b", 2], ["c", 3], ["d", 4]]));
});
