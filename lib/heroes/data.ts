import "server-only";
import { heroThumb } from "@/components/hero/hero-avatar";
import { groupFact, groupValue } from "@/components/tolly/tolly-parts";
import { heroPhoto } from "@/lib/constants/photos";
import { compactCount } from "@/lib/data/real/hero-facts";
import { getHomeData } from "@/lib/home/data";
import { getLedger, isHit, isJudged, longestStreak, type FilmAtom } from "@/lib/ledger";
import { getHeroSummaries, type HeroSummary } from "@/lib/ledger-rows";
import { getTollyHero, getTollyRanking } from "@/lib/tolly/view";
import type { HFilm, PartKey } from "@/lib/home/types";
import { PARTS, type CFilm, type CHero, type HeroGroup, type HeroStats, type OtherHero, type PickHero } from "@/lib/heroes/types";

export const INDUSTRY: Record<string, string> = { telugu: "Telugu", tamil: "Tamil", malayalam: "Malayalam", kannada: "Kannada", hindi: "Hindi" };

export const mark = (f: FilmAtom): HFilm => ({ s: f.slug, t: f.title, y: f.year, o: f.outcome, v: f.verdict, g: f.gross });

/** The career numbers the leaderboard shows, for any list of films. */
export function statsOf(s: Pick<HeroSummary, "slug" | "name" | "industry" | "debut">, films: FilmAtom[]): HeroStats {
  const judged = films.filter(isJudged);
  const withGross = films.filter((f) => f.gross !== null);
  const biggest = [...withGross].sort((a, b) => (b.gross ?? 0) - (a.gross ?? 0))[0];
  const last = judged.slice(-5);
  return {
    s: s.slug,
    n: s.name,
    img: heroThumb(heroPhoto(s.slug)),
    ind: s.industry,
    debut: films[0]?.year ?? s.debut,
    films: films.length,
    judged: judged.length,
    hits: judged.filter(isHit).length,
    bb: judged.filter((f) => f.outcome === "blockbuster").length,
    flops: judged.filter((f) => f.outcome === "flop" || f.outcome === "disaster").length,
    gross: withGross.reduce((a, f) => a + (f.gross ?? 0), 0),
    grossN: withGross.length,
    big100: withGross.filter((f) => (f.gross ?? 0) >= 100).length,
    biggest: biggest ? mark(biggest) : null,
    last5: films.slice(-5).map(mark),
    form: last.filter(isHit).length,
    formN: last.length,
    streak: longestStreak(films).length,
    career: films.map(mark),
  };
}

/** Which list a hero sits in: ranked, a Telugu hero not ranked yet, or a star from another industry. */
export const groupOf = (s: Pick<HeroSummary, "qualified" | "industry">): HeroGroup => (s.qualified ? "ranked" : s.industry === "telugu" ? "unranked" : "outside");

/** Why a hero has no rank, in words a fan can follow. */
export function plainReason(s: Pick<HeroSummary, "industry" | "reason" | "name">): string {
  if (s.industry !== "telugu") {
    const ind = INDUSTRY[s.industry] ?? "Indian";
    return `A ${ind} star. We track his films that release in Telugu, but the Tolly Index only ranks Telugu heroes.`;
  }
  const r = s.reason ?? "";
  const m = /^(\d+) of (\d+) films complete \((\d+)%, needs (\d+)%\)$/.exec(r);
  if (m) return `${m[1]} of his ${m[2]} films have a full film score so far. We rank a hero once ${m[4]}% of them do.`;
  const n = /^only (\d+) complete films? \(needs (\d+)\)$/.exec(r);
  if (n) return `Only ${n[1]} of his films ${n[1] === "1" ? "has" : "have"} a full film score so far. We rank a hero from ${n[2]}.`;
  if (/no Telugu lead films/i.test(r)) return "No Telugu films as the lead since 2000 in our list, so there is nothing to score yet.";
  if (/box-office record/i.test(r)) return "We are still checking his box-office record. He joins the ranking once it is complete.";
  return r ? `Not ranked yet: ${r}.` : "Not enough of his films have a full score yet.";
}

/** Everyone the heroes page lists: the ranked heroes (home shapes) and the two groups outside the ranking. */
export async function getHeroesPage() {
  const [home, summaries, ledger] = await Promise.all([getHomeData(), getHeroSummaries(), getLedger()]);
  const others: OtherHero[] = summaries
    .filter((s) => !s.qualified)
    .map((s) => ({ ...statsOf(s, ledger.byHero.get(s.slug) ?? []), group: groupOf(s) as OtherHero["group"], why: plainReason(s) }))
    .filter((h) => h.films > 0)
    .sort((a, b) => b.hits - a.hits || b.films - a.films || a.n.localeCompare(b.n));
  return {
    asOf: home.asOf,
    ranked: home.heroes,
    unranked: others.filter((h) => h.group === "unranked"),
    outside: others.filter((h) => h.group === "outside"),
  };
}

/** Compare: the picker list (everyone) and full data for the heroes asked for. */
export async function getCompare(slugs: string[]) {
  const [summaries, ledger] = await Promise.all([getHeroSummaries(), getLedger()]);
  const { ranked } = getTollyRanking();
  const of = ranked.length;
  const pick: PickHero[] = summaries
    .map((s) => ({ s: s.slug, n: s.name, rank: s.qualified ? s.rank : null, group: groupOf(s) }))
    .sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999) || a.n.localeCompare(b.n));
  const bySlug = new Map(summaries.map((s) => [s.slug, s]));
  const heroes: CHero[] = slugs
    .map((slug) => bySlug.get(slug))
    .filter((s): s is HeroSummary => !!s)
    .map((s) => {
      const films = ledger.byHero.get(s.slug) ?? [];
      const t = getTollyHero(s.slug);
      const g = groupOf(s);
      const st = statsOf(s, films);
      const isRanked = g === "ranked" && t;
      return {
        ...st,
        rank: isRanked ? t.rank : null,
        idx: isRanked ? t.index : null,
        of,
        group: g,
        why: g === "ranked" ? null : plainReason(s),
        parts: isRanked ? (Object.fromEntries(PARTS.map(([k]) => [k, groupValue(t, k).value])) as Record<PartKey, number | null>) : null,
        facts: isRanked ? (Object.fromEntries(PARTS.map(([k]) => [k, groupFact(t, k, compactCount)])) as Record<PartKey, string | null>) : null,
        career: films.map((f): CFilm => ({ ...mark(f), d: f.director?.name ?? null, ds: f.director?.slug ?? null })),
      };
    });
  return { pick, heroes };
}
