import { describe, expect, it } from "vitest";
import { directorBlurb, directorHeroesLine, heroCareerLine, heroCostarsLine, heroDirectorsLine, heroStandingLine, moneyLine, yearLine } from "@/lib/voice";
import { plainReason } from "@/lib/heroes/data";

const f = (n: number) => Array.from({ length: n }, () => ({}));

describe("generated sentences", () => {
  it("hero career line changes with the hit rate and stays grammatical at zero and one", () => {
    const none = { length: 0 };
    expect(heroCareerLine({ hits: 0, judged: 0, streak: none })).toMatch(/No box-office verdict/);
    expect(heroCareerLine({ hits: 1, judged: 1, streak: none })).toBe("Only 1 film with a verdict so far (1 hit), far too early to judge the man.");
    expect(heroCareerLine({ hits: 0, judged: 6, streak: none })).toMatch(/^None of his 6 films/);
    const lines = new Set([[9, 12], [5, 10], [3, 10], [1, 10]].map(([hits, judged]) => heroCareerLine({ hits, judged, streak: none })));
    expect(lines.size).toBe(4);
    expect(heroCareerLine({ hits: 1, judged: 10, streak: none })).toMatch(/turned into a hit\./);
    expect(heroCareerLine({ hits: 6, judged: 10, streak: { length: 5, from: { title: "A" }, to: { title: "B" } } })).toMatch(/5 hits in a row, A through B\.$/);
    expect(heroCareerLine({ hits: 6, judged: 10, streak: { length: 2, from: { title: "A" }, to: { title: "B" } } })).toMatch(/back-to-back hits with A and B\.$/);
  });

  it("standing line names ties at No. 1 and the weak spot", () => {
    const parts = [
      { label: "Audience", rank: 1, of: 40 },
      { label: "Fame", rank: 1, of: 38 },
      { label: "Career", rank: 30, of: 40 },
    ];
    const s = heroStandingLine(parts, 39);
    expect(s).toContain("No. 1 on audience and fame");
    expect(s).toContain("Career is where he drops points (30th)");
    expect(heroStandingLine([{ label: "Box office", rank: 3, of: 40 }], 39)).toContain("Box office is his strong suit, 3rd of 40.");
  });

  it("director and co-star lines handle one, all one-offs and ties", () => {
    expect(heroDirectorsLine([{ name: "X", films: f(1) }])).toBe("One director so far: X, for his only film here.");
    expect(heroDirectorsLine([{ name: "X", films: f(1) }, { name: "Y", films: f(1) }])).toMatch(/^2 directors, never the same one twice/);
    expect(heroDirectorsLine([{ name: "X", films: f(3) }, { name: "Y", films: f(3) }, { name: "Z", films: f(1) }])).toBe("X and Y have directed him 3 times each, more than anyone. 3 directors in all.");
    expect(heroDirectorsLine([{ name: "X", films: f(2) }, { name: "Y", films: f(1) }])).toBe("X directed him twice, more than anyone. 2 directors in all.");
    expect(heroCostarsLine([{ name: "A", films: f(1) }])).toBe("Only one hero has shared the lead with him: A, once.");
    expect(heroCostarsLine([{ name: "A", films: f(2) }, { name: "B", films: f(2) }])).toContain("A and B twice each");
    expect(directorHeroesLine([{ n: "A", films: f(1), hits: 0 }, { n: "B", films: f(1), hits: 1 }])).toBe("2 heroes, one film each so far. No regular yet.");
    expect(directorHeroesLine([{ n: "A", films: f(5), hits: 1 }, { n: "B", films: f(1), hits: 1 }])).toBe("A is his go-to hero: 5 films together, 1 hit.");
  });

  it("director blurb by rank and by distance from the table", () => {
    const base = { rankedCount: 60, minJudged: 4, films: 12, heroes: 1, blockbusters: 1 };
    expect(directorBlurb({ ...base, ranked: true, rank: 1, hits: 9, judged: 12 })).toBe("The No. 1 director on our table, out of 60. More of his films hit than miss, by a distance. 12 Telugu films with 1 hero we track, 1 blockbuster among them.");
    expect(directorBlurb({ ...base, ranked: false, rank: null, hits: 1, judged: 3 })).toMatch(/^One more verdict and he makes the table: 3 of the 4/);
    expect(directorBlurb({ ...base, ranked: false, rank: null, hits: 0, judged: 0 })).toMatch(/none of his films has a verdict/);
  });

  it("money and year lines", () => {
    expect(moneyLine(null)).toBeNull();
    expect(moneyLine(0.4)).toMatch(/fell short/);
    expect(moneyLine(2.5)).toMatch(/2× line/);
    expect(yearLine("F", 2017, 1, 120, "Telugu films")).toBe("F is the best-loved of the 120 scored Telugu films of 2017. Top of its class.");
    expect(yearLine("F", 2017, null, 0, "Telugu films")).toBe("The best-loved Telugu films of 2017, going by film score.");
  });

  it("why a hero has no rank reads right for every reason", () => {
    expect(plainReason({ industry: "tamil", reason: null, name: "X" })).toMatch(/^Tamil cinema is his home ground\./);
    expect(plainReason({ industry: "bhojpuri", reason: null, name: "X" })).toMatch(/^He comes from another industry\./);
    expect(plainReason({ industry: "telugu", reason: "only 1 complete film (needs 5)", name: "X" })).toBe("Only 1 of his films has a full film score so far, and we start ranking at 5. 4 more to go.");
    expect(plainReason({ industry: "telugu", reason: "only 4 complete films (needs 5)", name: "X" })).toMatch(/One more and he is in\.$/);
    expect(plainReason({ industry: "telugu", reason: "no complete films (needs 5)", name: "X" })).toMatch(/^None of his films has a full film score yet/);
    expect(plainReason({ industry: "telugu", reason: "8 of 10 films complete (80%, needs 90%)", name: "X" })).toMatch(/^So close\. 8 of his 10 films have/);
    expect(plainReason({ industry: "telugu", reason: "2 of 10 films complete (20%, needs 90%)", name: "X" })).toMatch(/only 20%/);
  });
});
