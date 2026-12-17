import "server-only";
import data from "@/lib/data/friday/weeks.json";
import { INITIAL_ROSTER } from "@/lib/constants/roster";
import { heroImg } from "@/lib/director-rows";
import { directorSlug, getDirectors } from "@/lib/directors";
import { wikiUrl } from "@/lib/friday/extract";
import { filmId, titleKey } from "@/lib/friday/manual";
import { addDays, daysBetween, fridayOf, latestGross, openingDay, recovery, type Recovery } from "@/lib/friday/merge";
import type { DayPoint, FridayData, FridayFilm, Money, Ott, Result, Source } from "@/lib/friday/types";
import { getLedger } from "@/lib/ledger";
import { getHeroSummaries } from "@/lib/ledger-rows";

/** The Friday hub's view of lib/data/friday/weeks.json, matched to the site's hero, director and film pages. */

export const friday = data as FridayData;

export interface HubFilm {
  id: string;
  title: string;
  date: string;
  kind: FridayFilm["kind"];
  language: string | null;
  released: boolean;
  /** Our film page, when the film is one we track. */
  page: string | null;
  wiki: string | null;
  listedBy: Source;
  heroes: { slug: string; name: string; img: string | null }[];
  others: string[];
  director: { name: string; slug: string | null } | null;
  budget: Money | null;
  breakEven: Money | null;
  opening: DayPoint | null;
  latest: DayPoint | null;
  dayWise: (DayPoint & { added: number | null })[];
  recovery: Recovery;
  ott: Ott | null;
  verdict: { value: Result | string; source: Source } | null;
  updatedAt: string;
}

export interface HubWeek {
  friday: string;
  films: HubFilm[];
}

export interface Hub {
  today: string;
  checkedAt: string;
  updatedAt: string;
  sources: string[];
  thisWeek: HubWeek;
  lastWeek: HubWeek;
  /** The weeks before last Friday that the data still covers, newest first. */
  earlier: HubWeek[];
  /** The next four Fridays after this one. */
  upcoming: HubWeek[];
}

const fold = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\(.*?\)/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

export const todayIST = () => new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10);

export async function getHub(today = todayIST()): Promise<Hub> {
  const [ledger, summaries, directors] = await Promise.all([getLedger(), getHeroSummaries(), getDirectors()]);
  // Cast names as release lists write them → hero page (display name, plus the Wikipedia names we use for him).
  const names = new Map(summaries.map((s) => [s.slug, s.name]));
  const heroBy = new Map<string, string>();
  for (const [slug, name] of names) heroBy.set(fold(name), slug);
  for (const r of INITIAL_ROSTER) if (names.has(r.slug)) for (const w of r.wiki) heroBy.set(fold(w), r.slug);
  const dirPages = new Map(directors.map((d) => [d.slug, d.name]));
  const filmByKey = new Map(ledger.films.map((f) => [titleKey(f.title, f.year), f]));

  const view = (f: FridayFilm): HubFilm => {
    const year = Number(f.date.slice(0, 4));
    const atom = ledger.bySlug.get(filmId(f.title, year)) ?? filmByKey.get(titleKey(f.title, year)) ?? null;
    const heroes: HubFilm["heroes"] = [];
    const others: string[] = [];
    for (const c of f.cast) {
      const slug = heroBy.get(fold(c));
      if (slug && !heroes.some((h) => h.slug === slug)) heroes.push({ slug, name: names.get(slug) ?? c, img: heroImg(slug) });
      else if (!slug) others.push(c.replace(/\s*\(.*?\)\s*/g, " ").trim());
    }
    for (const h of atom?.heroes ?? []) if (!heroes.some((x) => x.slug === h.slug)) heroes.unshift({ ...h, img: heroImg(h.slug) });
    const ds = directorSlug(f.director);
    const latest = latestGross(f);
    const target = recovery(latest?.grossCr ?? null, f.breakEven, f.budget);
    // A verdict from an editor (with its source) first; otherwise the one on our own film page, if it has one.
    const verdict = f.verdict ?? (atom?.verdict && atom.outcome !== "recent" ? { value: atom.verdict, source: { name: "Tollywood Analysis film page", url: `/film/${atom.slug}`, via: null } } : null);
    return {
      id: f.id,
      title: f.title,
      date: f.date,
      kind: f.kind,
      language: f.language,
      released: f.date <= today,
      page: atom?.slug ?? null,
      wiki: f.wiki ? wikiUrl(f.wiki) : null,
      listedBy: f.listedBy,
      heroes,
      others: others.slice(0, Math.max(1, 3 - heroes.length)),
      director: f.director ? { name: (ds && dirPages.get(ds)) || f.director, slug: ds && dirPages.has(ds) ? ds : null } : null,
      budget: f.budget,
      breakEven: f.breakEven,
      opening: openingDay(f),
      latest,
      dayWise: f.dayWise.map((p, i) => ({ ...p, added: i > 0 ? Math.round((p.grossCr - f.dayWise[i - 1].grossCr) * 100) / 100 : null })),
      recovery: target,
      ott: f.ott,
      verdict,
      updatedAt: f.updatedAt,
    };
  };

  const byFriday = new Map(friday.weeks.map((w) => [w.friday, w.films]));
  const week = (fri: string): HubWeek => ({ friday: fri, films: (byFriday.get(fri) ?? []).map(view) });
  const thisFri = fridayOf(today);
  const lastFri = addDays(thisFri, -7);
  return {
    today,
    checkedAt: friday.checkedAt,
    updatedAt: friday.updatedAt,
    sources: friday.sources,
    thisWeek: week(thisFri),
    lastWeek: week(lastFri),
    earlier: friday.weeks
      .filter((w) => w.friday < lastFri && daysBetween(w.friday, today) <= 35)
      .map((w) => week(w.friday))
      .reverse(),
    upcoming: [1, 2, 3, 4].map((n) => week(addDays(thisFri, 7 * n))),
  };
}
