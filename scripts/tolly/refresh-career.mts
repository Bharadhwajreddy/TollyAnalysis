/**
 * Tolly Index — refresh the career factors without the downloaded data archive.
 *
 * `npm run tolly:compute` needs .cache (IMDb, Wikidata, page views) to score films. Only the audience
 * factor depends on that; every other factor (success ratio, hits, box office, recent form, fame, career)
 * comes from the committed snapshot and follower files. This script keeps each hero's audience score
 * (filmIndex) as last computed and re-applies all the other factors, so a corrected result or lead credit
 * reaches the Tolly Index straight away.
 *
 * Limits: a film newly added to a hero only counts in his audience score after the next full compute.
 *
 * Usage: npm run tolly:career            (writes lib/data/tolly/heroes.json and heroes.csv)
 *        npm run tolly:career -- --check (recomputes from the stored career numbers and reports any drift)
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { getHeroSnapshots } from "@/lib/repositories";
import { INITIAL_ROSTER } from "@/lib/constants/roster";
import { REPORTED_INSTAGRAM } from "@/lib/data/real/reported-social";
import { applyHeroFactors, HERO_FACTORS, HERO_WEIGHTS, round, type HeroCareer, type HeroFollowers, type TollyHeroResult } from "@/lib/tolly";

const check = process.argv.includes("--check");
const path = "lib/data/tolly/heroes.json";
const read = (p: string) => JSON.parse(readFileSync(p, "utf8"));
const file: { meta: { asOf: string; heroRules: Record<string, unknown> } & Record<string, unknown>; heroes: (TollyHeroResult & { profile: unknown })[] } = read(path);
const { asOf } = file.meta;
const heroes = file.heroes;
const before = new Map(heroes.map((h) => [h.slug, { index: h.index, band: h.band, career: h.career }]));

// Back to the film-only score and band, as scoreHeroes left them.
for (const h of heroes) {
  const weight = HERO_FACTORS.filter((f) => (h.factors?.[f.key]?.value ?? null) !== null).reduce((a, f) => a + HERO_WEIGHTS[f.key], 0);
  if (h.qualified && h.filmIndex !== null && h.filmIndex !== undefined) {
    h.index = h.filmIndex;
    if (h.band !== null && weight) h.band = round((h.band * weight) / HERO_WEIGHTS.audience, 3);
  }
}

// Followers, exactly as compute.mts builds them.
const snap = read("lib/data/real/snapshot.json");
const editor: Record<string, { counts: HeroFollowers["counts"]; noAccount: boolean }> = existsSync("lib/data/real/hero-followers.json")
  ? read("lib/data/real/hero-followers.json").heroes
  : {};
const followers: HeroFollowers[] = snap.heroes.map((h: { slug: string }) => {
  const e = editor[h.slug];
  const counts = [...(e?.counts ?? [])];
  const press = (REPORTED_INSTAGRAM.followers as Record<string, number>)[h.slug];
  if (press && !counts.some((c) => c.platform === "instagram")) counts.push({ platform: "instagram", followers: press, date: REPORTED_INSTAGRAM.date });
  const pending = !e && !!INITIAL_ROSTER.find((r) => r.slug === h.slug)?.homeLanguage;
  return { slug: h.slug, counts, noAccount: !!e?.noAccount, pending };
});

// Career numbers: the stored ones for --check, else fresh from the snapshot (as compute.mts does).
let career: HeroCareer[];
if (check) {
  career = heroes.filter((h) => h.career).map((h) => ({ slug: h.slug, ...h.career! }));
} else {
  const careerSnaps = await getHeroSnapshots("all_time", true);
  career = careerSnaps.map((c) => {
    const all = c.metrics.overallSuccessRatio;
    const recent = c.metrics.recentSuccessRatio;
    const judged = all.value === null ? 0 : all.coverage.numerator;
    const recentJudged = recent.value === null ? 0 : recent.coverage.numerator;
    const v = (k: keyof typeof c.metrics) => (c.metrics[k].status === "insufficient" ? null : c.metrics[k].value);
    return {
      slug: c.slug,
      judged,
      hits: Math.round(((all.value ?? 0) / 100) * judged),
      recentJudged,
      recentHits: Math.round(((recent.value ?? 0) / 100) * recentJudged),
      leadFilms: c.metrics.films.value ?? 0,
      blockbusters: v("blockbusters"),
      bigFilms: v("bigFilms"),
      totalGross: v("totalGross"),
      topGross: v("topGross"),
      avgGross: v("avgGross"),
      grossFilms: c.metrics.totalGross.coverage.numerator,
      yearsActive: v("yearsActive"),
      peakFilms: v("peakFilms"),
      releaseGap: v("releaseGap"),
    };
  });
}

const fame = applyHeroFactors(heroes, followers, career, asOf);
for (const h of heroes) if (h.band !== null) h.band = round(h.band);
heroes.sort((a, b) => (b.index ?? -1) - (a.index ?? -1) || b.complete / Math.max(1, b.judged) - a.complete / Math.max(1, a.judged));

let moved = 0;
for (const h of heroes) {
  const b = before.get(h.slug)!;
  if (b.index === h.index && b.band === h.band) continue;
  moved++;
  const c = h.career;
  console.log(`${h.name.padEnd(24)} ${b.index ?? "—"} → ${h.index ?? "—"}${b.band !== h.band ? `  (band ${b.band} → ${h.band})` : ""}  hits ${b.career?.hits}/${b.career?.judged} → ${c?.hits}/${c?.judged}`);
}
console.log(`${moved} heroes changed; typical hit rate ${round(fame.successPrior * 100)}%`);
if (check) process.exit(moved ? 1 : 0);

file.meta.heroRules = { ...file.meta.heroRules, successPrior: fame.successPrior };
writeFileSync(path, JSON.stringify(file, null, 1) + "\n");
const csv = (rows: (string | number | null)[][]) => rows.map((r) => r.map((v) => (v === null ? "" : /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : v)).join(",")).join("\n") + "\n";
writeFileSync(
  "lib/data/tolly/heroes.csv",
  csv([
    ["rank", "hero", "tolly_index", "band", "rating", "reach", "stay", "complete_films", "judged_films", "provisional", "spread", "best_films", "not_ranked_because"],
    ...heroes.map((h, i) => [h.qualified ? i + 1 : null, h.name, h.index, h.band, h.pillars?.rating ?? null, h.pillars?.reach ?? null, h.pillars?.stay ?? null, h.complete, h.judged, h.provisional, h.spread, h.best.map((b) => `${b.title} (${b.year}) ${b.index}`).join("; "), h.reason]),
  ]),
);
