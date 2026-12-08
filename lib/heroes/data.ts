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

/**
 * Why a hero has no rank, in words a fan can follow. The rule is the same for everyone: a hero is counted on the films
 * he led that released in Telugu since 2000, and ranked once at least 5 of them are fully scored and they make up 90%
 * of his films with a known result. A star from another industry clears one more gate first: an editor checks the
 * box-office verdicts of 90% of his counted films by hand (`heldBack` until then). Rajinikanth, Dulquer Salmaan and
 * Karthi cleared it and are ranked like anyone else.
 */
export function plainReason(s: Pick<HeroSummary, "industry" | "reason" | "name"> & { heldBack?: boolean }): string {
  const r = s.reason ?? "";
  const checking = /box-office record/i.test(r);
  const why = checking ? "" : scoreReason(r);
  if (s.industry !== "telugu") {
    const ind = INDUSTRY[s.industry];
    const home = `${ind ? `${ind} cinema is his home ground.` : "He comes from another industry."} We count his films that release in Telugu, hits and flops alike, and rank him on the same rules as any Telugu hero, plus one extra step: a hand check of his Telugu box-office verdicts, film by film.`;
    if (checking) return `${home} His check isn’t finished yet, so for now he watches from the stands.`;
    if (s.heldBack) return `${home} ${why} His hand check is still running too.`;
    return `${home} His check is done. ${why}`;
  }
  if (checking) return "We are still going through his box-office record verdict by verdict. He joins the ranking once that check is done.";
  return why;
}

/** The film-score half of the reason (how many of his films are fully scored, against what the ranking needs). */
function scoreReason(r: string): string {
  const m = /^(\d+) of (\d+) films complete \((\d+)%, needs (\d+)%\)$/.exec(r);
  if (m) {
    const [have, of, share, need] = [m[1], m[2], m[3], m[4]].map(Number);
    const films = `${have} of his ${of} films ${have === 1 ? "has" : "have"} a full film score so far`;
    if (need - share <= 10) return `So close. ${films}, that is ${share}%, and we rank a hero at ${need}%. One or two more scored films and he is in.`;
    return `${films}, only ${share}%. We rank a hero once ${need}% of his films are fully scored, so for now he waits outside the gate.`;
  }
  const n = /^only (\d+) complete films? \(needs (\d+)\)$/.exec(r);
  if (n) {
    const [have, need] = [Number(n[1]), Number(n[2])];
    if (have === 0) return `None of his films has a full film score yet, and we start ranking at ${need}. Give him a few releases.`;
    return `Only ${have} of his films ${have === 1 ? "has" : "have"} a full film score so far, and we start ranking at ${need}. ${need - have === 1 ? "One more and he is in." : `${need - have} more to go.`}`;
  }
  const z = /^no complete films \(needs (\d+)\)$/.exec(r);
  if (z) return `None of his films has a full film score yet, and we start ranking at ${z[1]}. Give him a few releases.`;
  if (/no Telugu lead films/i.test(r)) return "No Telugu film with him as the lead since 2000 in our list, so there is nothing to score yet.";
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
