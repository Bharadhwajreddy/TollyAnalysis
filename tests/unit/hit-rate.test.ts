import { describe, expect, it } from "vitest";
import { countsInRate, getLedger, hitRateOf, isHit } from "@/lib/ledger";
import { getHeroSummaries } from "@/lib/ledger-rows";
import { getExplorerHeroes } from "@/lib/explorer";
import { getHeroSnapshots } from "@/lib/repositories";
import { getTollyHero } from "@/lib/tolly/view";

describe("hit rate = hits ÷ released films, the same on every page", () => {
  it("Nikhil Siddhartha: 10 hits from 19 films is 52.6%", async () => {
    const films = (await getLedger()).byHero.get("nikhil-siddhartha")!;
    expect(films.filter(countsInRate).length).toBe(19);
    expect(films.filter(isHit).length).toBe(10);
    expect(Math.round(hitRateOf(films)! * 1000) / 10).toBe(52.6);
  });

  it("a film with no reported result counts in the films, not in the hits", async () => {
    const films = (await getLedger()).byHero.get("nikhil-siddhartha")!;
    expect(films.some((f) => f.outcome === "unknown")).toBe(true);
    expect(films.filter(countsInRate).length).toBe(films.filter((f) => f.outcome !== "recent").length);
  });

  it("every hero's rate agrees across the hero pages, explorer, engine and Tolly Index", async () => {
    const ledger = await getLedger();
    const sums = new Map((await getHeroSummaries()).map((s) => [s.slug, s]));
    const ex = new Map((await getExplorerHeroes()).map((s) => [s.slug, s]));
    const snaps = new Map((await getHeroSnapshots("all_time", true)).map((s) => [s.slug, s]));
    for (const [slug, films] of ledger.byHero) {
      const counted = films.filter(countsInRate);
      const hits = counted.filter(isHit).length;
      const s = sums.get(slug)!;
      expect([slug, s.hits, s.judged]).toEqual([slug, hits, counted.length]);
      const e = ex.get(slug)!;
      expect([slug, e.hits, e.judged]).toEqual([slug, hits, counted.length]);
      const engine = snaps.get(slug)?.metrics.overallSuccessRatio;
      if (engine?.value !== null && engine) expect([slug, engine.coverage.numerator, Math.round((engine.value / 100) * engine.coverage.numerator)]).toEqual([slug, counted.length, hits]);
      const t = getTollyHero(slug)?.career;
      if (t) expect([slug, t.hits, t.judged]).toEqual([slug, hits, counted.length]);
    }
  });
});
