import { describe, expect, it } from "vitest";
import { directorBlurb, directorHeroesLine, heroCareerLine, heroCostarsLine, heroDirectorsLine, heroStandingLine, moneyLine, pairingLine, yearLine } from "@/lib/voice";
import { plainReason } from "@/lib/heroes/data";

const f = (n: number) => Array.from({ length: n }, () => ({}));

describe("generated sentences", () => {
  it("hero career line changes with the hit rate and stays grammatical at zero and one", () => {
    const none = { length: 0 };
    expect(heroCareerLine({ hits: 0, judged: 0, streak: none })).toBe("No verdicts yet. The bars below are still waiting for colour.");
    expect(heroCareerLine({ hits: 1, judged: 1, streak: none })).toBe("Only 1 film with a verdict so far (1 hit). Too early to judge him ra.");
    expect(heroCareerLine({ hits: 0, judged: 6, streak: none })).toMatch(/^None of his 6 films/);
    const lines = new Set([[9, 12], [5, 10], [3, 10], [1, 10]].map(([hits, judged]) => heroCareerLine({ hits, judged, streak: none })));
    expect(lines.size).toBe(4);
    expect(heroCareerLine({ hits: 1, judged: 10, streak: none })).toMatch(/turned into a hit\. Tough record/);
    expect(heroCareerLine({ hits: 6, judged: 10, streak: { length: 5, from: { title: "A" }, to: { title: "B" } } })).toMatch(/5 hits in a row from A to B\. Peak era ra\.$/);
    expect(heroCareerLine({ hits: 6, judged: 10, streak: { length: 2, from: { title: "A" }, to: { title: "B" } } })).toMatch(/Best run was back-to-back hits, A and B\.$/);
  });

  it("standing line names ties at No. 1 and the weak spot", () => {
    const parts = [
      { label: "Audience", rank: 1, of: 40 },
      { label: "Fame", rank: 1, of: 38 },
      { label: "Career", rank: 30, of: 40 },
    ];
    const s = heroStandingLine(parts, 39);
    expect(s).toContain("No. 1 on audience and fame. Nobody touches him there.");
    expect(s).toContain("Career is where he loses marks (30th).");
    expect(heroStandingLine([{ label: "Box office", rank: 3, of: 40 }], 39)).toBe("One part out of 100 against the other 39 ranked heroes. Box office is his strong point, 3rd of 40.");
  });

  it("director and co-star lines handle one, all one-offs and ties", () => {
    expect(heroDirectorsLine([{ name: "X", films: f(1) }])).toBe("Only X has directed him so far.");
    expect(heroDirectorsLine([{ name: "X", films: f(1) }, { name: "Y", films: f(1) }])).toMatch(/^2 directors, never the same one twice/);
    expect(heroDirectorsLine([{ name: "X", films: f(3) }, { name: "Y", films: f(3) }, { name: "Z", films: f(1) }])).toBe("X and Y have directed him 3 times each, more than anyone. 3 directors in all.");
    expect(heroDirectorsLine([{ name: "X", films: f(2) }, { name: "Y", films: f(1) }])).toBe("X directed him twice, more than anyone. 2 directors in all.");
    expect(heroCostarsLine([{ name: "A", films: f(1) }])).toBe("Only A has shared the lead with him, once.");
    expect(heroCostarsLine([{ name: "A", films: f(2) }, { name: "B", films: f(2) }])).toBe("2 heroes have shared the lead with him. A and B the most, twice each.");
    expect(directorHeroesLine([{ n: "A", films: f(1), hits: 0 }, { n: "B", films: f(1), hits: 1 }])).toBe("2 heroes, one film each. No regular yet.");
    expect(directorHeroesLine([{ n: "A", films: f(5), hits: 1 }, { n: "B", films: f(1), hits: 1 }])).toBe("A is his go-to hero. 5 films together, 1 hit.");
  });

  it("director blurb by rank and by distance from the table", () => {
    const base = { rankedCount: 60, minJudged: 4, films: 12, heroes: 1, blockbusters: 1 };
    expect(directorBlurb({ ...base, ranked: true, rank: 1, hits: 9, judged: 12 })).toBe("No. 1 of the 60 directors we rank. Boss level. Hits way more than he misses. 12 Telugu films with 1 hero we track, 1 blockbuster among them.");
    expect(directorBlurb({ ...base, ranked: false, rank: null, hits: 1, judged: 3 })).toMatch(/^One more verdict and he is on the table\. 3 of 4 done\./);
    expect(directorBlurb({ ...base, ranked: false, rank: null, hits: 0, judged: 0 })).toMatch(/^Not on the table yet\. None of his films has a verdict/);
  });

  it("money and year lines", () => {
    expect(moneyLine(null)).toBeNull();
    expect(moneyLine(0.4)).toMatch(/fell short/);
    expect(moneyLine(2.5)).toBe("Grossed at least twice its budget. That’s a hit in our books.");
    expect(yearLine("F", 2017, 1, 120, "Telugu films")).toBe("F is the most loved of the 120 scored Telugu films of 2017. Top of the year.");
    expect(yearLine("F", 2017, null, 0, "Telugu films")).toBe("The most loved Telugu films of 2017, by film score.");
  });

  it("why a hero has no rank reads right for every reason", () => {
    expect(plainReason({ industry: "tamil", reason: null, name: "X" })).toMatch(/^Tamil cinema is his home ground\./);
    expect(plainReason({ industry: "bhojpuri", reason: null, name: "X" })).toMatch(/^He comes from another industry\./);
    expect(plainReason({ industry: "telugu", reason: "only 1 complete film (needs 5)", name: "X" })).toBe("Only 1 of his films has a full film score so far and the cut is 5. 4 more to go.");
    expect(plainReason({ industry: "telugu", reason: "only 4 complete films (needs 5)", name: "X" })).toMatch(/One more and he is in\.$/);
    expect(plainReason({ industry: "telugu", reason: "no complete films (needs 5)", name: "X" })).toMatch(/^None of his films has a full film score yet/);
    expect(plainReason({ industry: "telugu", reason: "8 of 10 films complete (80%, needs 90%)", name: "X" })).toMatch(/^So close\. 8 of his 10 films have/);
    expect(plainReason({ industry: "telugu", reason: "2 of 10 films complete (20%, needs 90%)", name: "X" })).toMatch(/only 20%/);
  });

  it("perfect records, one miss, zero and one never read as a mixed record", () => {
    const none = { length: 0 };
    expect(heroCareerLine({ hits: 6, judged: 6, streak: none })).toMatch(/^All 6 of his films with a result were hits\. Not one miss/);
    expect(heroCareerLine({ hits: 9, judged: 10, streak: none })).toMatch(/One miss in 10/);
    expect(heroCareerLine({ hits: 3, judged: 4, streak: none })).not.toMatch(/One miss/);
    expect(heroCareerLine({ hits: 0, judged: 2, streak: none })).toContain("(no hits yet)");
    expect(heroCareerLine({ hits: 2, judged: 2, streak: none })).toContain("(both hits)");
    const base = { rankedCount: 74, minJudged: 4, films: 12, heroes: 8, blockbusters: 4, ranked: true };
    const raja = directorBlurb({ ...base, rank: 1, hits: 12, judged: 12 });
    expect(raja).toContain("Twelve films with a result, twelve hits. Not one miss.");
    expect(raja).not.toMatch(/hit than miss/);
    expect(directorBlurb({ ...base, rank: 3, hits: 9, judged: 10 })).toContain("One miss in ten films with a result");
    expect(directorBlurb({ ...base, rank: 60, hits: 0, judged: 5 })).toContain("Not one hit yet");
    expect(directorBlurb({ ...base, rank: 2, hits: 4, judged: 4, films: 1, heroes: 1, blockbusters: 1 })).toContain("1 Telugu film with 1 hero we track, 1 blockbuster among them.");
  });

  it("a hero who directs himself is never 'X and X'", () => {
    const cult = pairingLine({ hero: "Vishwak Sen", director: "Vishwak Sen", self: true, films: 3, hits: 1, judged: 2, withThis: true, nth: 3 });
    expect(`${cult.lead} ${cult.rest}`).toBe("Vishwak Sen directed himself here, his 3rd time calling action on his own film. 1 hit from 2 with a result.");
    const karma = pairingLine({ hero: "Adivi Sesh", director: "Adivi Sesh", self: true, films: 2, hits: 0, judged: 0, withThis: true, nth: 1 });
    expect(`${karma.lead} ${karma.rest}`).toBe("Adivi Sesh directed himself here, the 1st of the 2 films he has directed himself.");
    expect(pairingLine({ hero: "Pawan Kalyan", director: "Pawan Kalyan", self: true, films: 1, hits: 0, judged: 0, withThis: true }).lead).toBe("His own director.");
    expect(pairingLine({ hero: "A", director: "A", self: true, films: 0, hits: 0, judged: 0, withThis: false }).rest).toContain("directs himself here");
    const pair = pairingLine({ hero: "A", director: "B", self: false, films: 2, hits: 2, judged: 2, withThis: true });
    expect(`${pair.lead} ${pair.rest}`).toBe("A and B have made 2 films together. All 2 with a result were hits.");
    expect(pairingLine({ hero: "A", director: "B", self: false, films: 1, hits: 1, judged: 1, withThis: false }).rest).toBe("have made one film together. The one with a result was a hit.");
    expect(heroDirectorsLine([{ name: "Me", slug: "me", films: f(3) }, { name: "Y", slug: "y", films: f(1) }], { slug: "me", name: "Me" })).toBe("His favourite director is the man in the mirror. He directed himself 3 times. 2 directors in all, himself included.");
    expect(heroDirectorsLine([{ name: "Y", slug: "y", films: f(2) }, { name: "Me", slug: null, films: f(2) }], { slug: "me", name: "Me" })).toBe("Y has directed him twice, and he has directed himself as many times. Tie ra. 2 directors in all, himself included.");
    expect(directorHeroesLine([{ s: "me", n: "Me", films: f(3), hits: 1 }], "me")).toBe("Only one hero so far and it’s him, 3 films with himself in the lead.");
  });

  it("stars from other industries get the true rule, never 'only ranks Telugu heroes'", () => {
    const held = plainReason({ industry: "tamil", reason: "box-office record being checked", name: "X", heldBack: true });
    expect(held).toMatch(/Same rules as any Telugu hero, plus a hand check of every Telugu verdict\./);
    expect(held).not.toMatch(/only ranks Telugu/);
    expect(plainReason({ industry: "kannada", reason: "only 4 complete films (needs 5)", name: "X", heldBack: true })).toMatch(/One more and he is in\. Hand check still running too\.$/);
  });
});
