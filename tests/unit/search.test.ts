import { describe, expect, it } from "vitest";
import { GET } from "@/app/api/search/route";
import { FILM_ALIASES, HERO_ALIASES, heroNameMatches, rankMatches, scoreItem } from "@/lib/search";

type Item = { k: string; s: string; n: string; a?: string[] };
interface Index {
  heroes: Item[];
  films: Item[];
  directors: Item[];
}

describe("search ranking", () => {
  it("ranks an exact or alias match over a prefix, a prefix over a word start, and drops two-letter mid-word hits", () => {
    expect(scoreItem("Jr NTR", ["Tarak"], "tarak").score).toBeGreaterThan(scoreItem("Taraka Ratna", undefined, "tarak").score);
    expect(scoreItem("Prabhas", undefined, "pra").score).toBeGreaterThan(scoreItem("Ali Prakash", undefined, "pra").score);
    expect(scoreItem("Yogi", undefined, "og").score).toBe(0);
    expect(scoreItem("Yogendra", undefined, "gen").score).toBe(1);
  });

  it("keeps popularity order inside a tier", () => {
    const list = [
      { n: "Ram Charan", a: ["Charan"] },
      { n: "Ram Pothineni" },
    ];
    expect(rankMatches(list, "ram").map((r) => r.item.n)).toEqual(["Ram Charan", "Ram Pothineni"]);
  });
});

describe("search index with fan nicknames", async () => {
  const index = (await (await GET()).json()) as Index;
  const top = (list: Item[], q: string) => rankMatches(list, q)[0]?.item.s;

  it("every alias points at a hero or film that is in the index", () => {
    for (const slug of Object.keys(HERO_ALIASES)) expect(index.heroes.map((h) => h.s), slug).toContain(slug);
    for (const slug of Object.keys(FILM_ALIASES)) expect(index.films.map((f) => f.s), slug).toContain(slug);
  });

  it.each([
    ["tarak", "jr-ntr"],
    ["ntr", "jr-ntr"],
    ["bunny", "allu-arjun"],
    ["prince", "mahesh-babu"],
    ["darling", "prabhas"],
    ["rebel star", "prabhas"],
    ["mega power star", "ram-charan"],
    ["charan", "ram-charan"],
    ["power star", "pawan-kalyan"],
    ["pk", "pawan-kalyan"],
    ["natural star", "nani"],
    ["megastar", "chiranjeevi"],
    ["chiru", "chiranjeevi"],
    ["vd", "vijay-deverakonda"],
    ["rowdy", "vijay-deverakonda"],
    ["prabhas", "prabhas"],
  ])("“%s” puts %s first among heroes", (q, slug) => {
    expect(top(index.heroes, q)).toBe(slug);
  });

  it("“og” finds They Call Him OG and no director by a mid-word hit", () => {
    expect(top(index.films, "og")).toBe("they-call-him-og-2025");
    expect(rankMatches(index.directors, "og").map((r) => r.item.n)).not.toContain("Yogi");
    const best = (l: Item[]) => rankMatches(l, "og")[0]?.score ?? 0;
    expect(best(index.films)).toBeGreaterThan(best(index.directors));
  });
});

describe("heroes page filter box", () => {
  it("finds heroes by fan nickname as well as by name", () => {
    expect(heroNameMatches("Chiranjeevi", "chiranjeevi", "chiru")).toBe(true);
    expect(heroNameMatches("Allu Arjun", "allu-arjun", "Bunny")).toBe(true);
    expect(heroNameMatches("Jr NTR", "jr-ntr", "tarak")).toBe(true);
    expect(heroNameMatches("Nandamuri Taraka Ratna", "taraka-ratna", "tarak")).toBe(true);
    expect(heroNameMatches("Mahesh Babu", "mahesh-babu", "N.T.R")).toBe(false);
    expect(heroNameMatches("Jr NTR", "jr-ntr", "N.T.R")).toBe(true);
    expect(heroNameMatches("Nani", "nani", "")).toBe(true);
    expect(heroNameMatches("Nani", "nani", "xyz")).toBe(false);
  });
});
