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
  it("gives tied heroes the same Tolly Index rank (Mahesh Babu and Prabhas)", () => {
    const { ranked } = getTollyRanking();
    const by = new Map(ranked.map((h) => [h.slug, h.rank]));
    expect(by.get("mahesh-babu")).toBe(by.get("prabhas"));
    for (const h of ranked) expect(h.rank).toBe(1 + ranked.filter((o) => (o.index as number) > (h.index as number)).length);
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
