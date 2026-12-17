import { describe, expect, it } from "vitest";
import { DIRECTOR_FACTORS, DIRECTOR_WEIGHTS, directorIndex, type DirectorIndexInput } from "@/lib/director-index";

const d = (slug: string, o: Partial<DirectorIndexInput>): DirectorIndexInput => ({
  slug,
  name: slug.toUpperCase(),
  judged: 6,
  hits: 3,
  flops: 2,
  recentJudged: 5,
  recentHits: 2,
  totalGross: 300,
  grossFilms: 4,
  ...o,
});

describe("Director Index", () => {
  it("has five factors whose weights add up to 100", () => {
    expect(DIRECTOR_FACTORS).toHaveLength(5);
    expect(Object.values(DIRECTOR_WEIGHTS).reduce((a, b) => a + b, 0)).toBe(100);
    expect(DIRECTOR_WEIGHTS).toEqual({ success: 35, hits: 20, gross: 20, safe: 15, recent: 10 });
  });

  it("puts the director who wins on every factor first, and stays inside 0 to 100", () => {
    const out = directorIndex([
      d("mid", {}),
      d("best", { judged: 12, hits: 12, flops: 0, recentHits: 5, totalGross: 4000, grossFilms: 6 }),
      d("worst", { judged: 5, hits: 0, flops: 5, recentHits: 0, totalGross: 20, grossFilms: 3 }),
    ]);
    expect(out.map((r) => r.slug)).toEqual(["best", "mid", "worst"]);
    expect(out.map((r) => r.rank)).toEqual([1, 2, 3]);
    for (const r of out) {
      expect(r.index).toBeGreaterThanOrEqual(0);
      expect(r.index).toBeLessThanOrEqual(100);
    }
  });

  it("pulls a short perfect record toward the typical director, so 4 for 4 is not 100", () => {
    const [a] = directorIndex([d("a", { judged: 4, hits: 4, flops: 0, recentJudged: 4, recentHits: 4 }), d("b", { judged: 10, hits: 3, flops: 4, recentHits: 1 })]);
    expect(a.factors.success).toBeLessThan(100);
    expect(a.factors.success).toBeGreaterThan(50);
  });

  it("works out the blend by hand: rates blended, counts as percentiles", () => {
    // Pooled hit rate: (2 + 6) / (4 + 8) = 2/3.
    const out = directorIndex([d("x", { judged: 4, hits: 2, flops: 1, recentJudged: 4, recentHits: 2, totalGross: 100 }), d("y", { judged: 8, hits: 6, flops: 0, recentJudged: 5, recentHits: 4, totalGross: 900 })]);
    const x = out.find((r) => r.slug === "x")!;
    // success = (2 + 2/3 × 5) / (4 + 5) = 59.3; recent = (2 + 2/3 × 2) / (4 + 2) = 55.6; percentiles with two: 0.
    expect(x.factors).toEqual({ success: 59.3, hits: 0, gross: 0, safe: 0, recent: 55.6 });
    expect(x.index).toBeCloseTo((35 * 59.3 + 10 * 55.6) / 100, 1);
  });

  it("leaves box office out for a director with fewer than 3 reported grosses and scales the rest up", () => {
    const out = directorIndex([d("thin", { grossFilms: 2 }), d("full", {})]);
    const thin = out.find((r) => r.slug === "thin")!;
    expect(thin.factors.gross).toBeNull();
    const f = thin.factors;
    const exact = (35 * f.success! + 20 * f.hits! + 15 * f.safe! + 10 * f.recent!) / 80;
    expect(thin.exact).toBeCloseTo(exact, 6);
  });

  it("breaks a dead heat on more films with a verdict, then hits, then box office, then name", () => {
    const out = directorIndex([d("b", {}), d("a", {})]);
    expect(out.map((r) => r.slug)).toEqual(["a", "b"]);
    expect(out[0].exact).toBe(out[1].exact);
  });
});
