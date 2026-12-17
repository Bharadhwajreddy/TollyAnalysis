import { describe, expect, it } from "vitest";
import { bestOfYear, filmRank, lovedFilms } from "@/lib/film-rank";
import { competitionRank, rankOf, rankWords } from "@/lib/rank";
import { getTollyRanking } from "@/lib/tolly/view";

describe("competition ranks (lib/rank)", () => {
  it("ties share a rank and the next rank skips: 1, 2, 3, 4, 4, 6", () => {
    const r = competitionRank([75.5, 73.1, 71.5, 71.2, 71.2, 67.6], (v) => v);
    expect(r.map((x) => x.rank)).toEqual([1, 2, 3, 4, 4, 6]);
    expect(r.map((x) => x.tied)).toEqual([false, false, false, true, true, false]);
  });
  it("leaves out missing values, ranks ascending on request, and agrees with rankOf", () => {
    expect(competitionRank([3, null, 1, 3], (v) => v, { asc: true }).map((x) => [x.item, x.rank])).toEqual([
      [1, 1],
      [3, 2],
      [3, 2],
    ]);
    expect(rankOf(71.2, [75.5, 73.1, 71.5, 71.2, 71.2])).toBe(4);
    expect(rankWords(4, true)).toBe("4th, tied");
    expect(rankWords(22)).toBe("22nd");
  });
  it("splits heroes level on the shown index by the unrounded index", () => {
    const { ranked } = getTollyRanking();
    const level = new Map<number, number[]>();
    for (const h of ranked) level.set(h.index as number, [...(level.get(h.index as number) ?? []), h.rank as number]);
    const ties = [...level.values()].filter((r) => r.length > 1);
    expect(ties.length).toBeGreaterThan(0);
    // Heroes level on the shown index still get their own consecutive places.
    for (const r of ties) expect([...r].sort((x, y) => x - y)).toEqual(r.map((_, i) => Math.min(...r) + i));
    // A higher shown index always means a better rank; ranks never depend on more than the tie-break.
    for (const h of ranked) for (const o of ranked) if ((o.index as number) > (h.index as number)) expect(o.rank as number).toBeLessThan(h.rank as number);
  });
});

describe("film ranks (lib/film-rank): one universe for the home lists and film pages", () => {
  it("a film's rank is its place in the home 'Most loved' list", async () => {
    const loved = await lovedFilms();
    for (const [i, f] of loved.slice(0, 10).entries()) {
      const r = await filmRank(f.slug);
      expect(r.rank).toBeLessThanOrEqual(i + 1);
      expect(r.telugu).toBe(true);
    }
    const rrr = loved.find((f) => f.slug === "rrr-2022");
    if (rrr) expect((await filmRank("rrr-2022")).rank).toBe(loved.indexOf(rrr) + 1);
  });
  it("'Best of {year}' is Telugu-made films only", async () => {
    const y = await bestOfYear(2017);
    expect(y.length).toBeGreaterThan(0);
    expect(y.every((f) => f.language === "te" && !f.dubbed)).toBe(true);
    expect(y.map((f) => f.title)).not.toContain("Mersal");
  });
});
