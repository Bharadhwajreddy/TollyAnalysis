import "server-only";
import { directorFilms, directorRow, heroImg, mark } from "@/lib/director-rows";
import { groupFact, groupValue } from "@/components/tolly/tolly-parts";
import { INITIAL_ROSTER } from "@/lib/constants/roster";
import { compactCount } from "@/lib/data/real/hero-facts";
import { directorPhoto } from "@/lib/director-photos";
import { directorSlug, getDirectors, slugify, type Director } from "@/lib/directors";
import { getLedger, isHit, countsInRate, longestStreak, type FilmAtom } from "@/lib/ledger";
import { getHeroSummaries } from "@/lib/ledger-rows";
import { upcomingReleases, releasesAsOf } from "@/lib/releases";
import { getHeroExcluded, load } from "@/lib/repositories";
import { getTollyHero, getTollyRanking, tollyMeta } from "@/lib/tolly/view";
import { lovedFilms, teluguFilms } from "@/lib/film-rank";
import { competitionRank } from "@/lib/rank";
import type { FriDirector, FriFilm, FriHero, HAnnounced, HDirector, HHero, HPoint, HTopFilm, HomeData, PartKey } from "@/lib/home/types";

const PARTS: PartKey[] = ["audience", "boxoffice", "recent", "fame", "career"];

const img = heroImg;

/** Hits among his last five released films. */
function formOf(films: FilmAtom[]) {
  const last = films.filter(countsInRate).slice(-5);
  return { form: last.filter(isHit).length, formN: last.length };
}

const fold = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\(.*?\)/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/** Cast names as written in release lists → hero slug (display name and the Wikipedia titles we use for him). */
function castMatcher(names: Map<string, string>) {
  const m = new Map<string, string>();
  for (const [slug, name] of names) m.set(fold(name), slug);
  for (const r of INITIAL_ROSTER) if (names.has(r.slug)) for (const w of r.wiki) m.set(fold(w), r.slug);
  return (cast: string) => m.get(fold(cast)) ?? null;
}

/** A clean title for an announced film (the source keys carry suffixes like " (2027 film)"). */
const cleanTitle = (t: string) =>
  t
    .replace(/^unlinked:/, "")
    .replace(/\|\d{4}$/, "")
    .replace(/ \((\d{4} )?(Indian |Telugu |Tamil |Malayalam )?film\)$/, "");

/** Writes each list entry's competition rank (ties share a number) into `rk`. */
function lovedRank(list: HTopFilm[], v: (f: HTopFilm) => number | null) {
  for (const r of competitionRank(list, v)) r.item.rk = r.rank;
}

let cached: HomeData | null = null;

export async function getHomeData(): Promise<HomeData> {
  if (cached) return cached;
  const [ledger, summaries, directors, loaded] = await Promise.all([getLedger(), getHeroSummaries(), getDirectors(), load()]);
  const { ranked } = getTollyRanking();
  const bySlug = new Map(summaries.map((s) => [s.slug, s]));

  const heroes: HHero[] = ranked.map((t) => {
    const s = bySlug.get(t.slug);
    const films = ledger.byHero.get(t.slug) ?? [];
    const judged = films.filter(countsInRate);
    const withGross = films.filter((f) => f.gross !== null);
    const biggest = [...withGross].sort((a, b) => (b.gross ?? 0) - (a.gross ?? 0))[0];
    return {
      s: t.slug,
      n: t.name,
      img: img(t.slug),
      rank: t.rank as number,
      idx: t.index as number,
      ind: s?.industry ?? "telugu",
      debut: s?.debut ?? null,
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
      ...formOf(films),
      streak: longestStreak(films).length,
      parts: Object.fromEntries(PARTS.map((k) => [k, groupValue(t, k).value])) as HHero["parts"],
      facts: Object.fromEntries(PARTS.map((k) => [k, groupFact(t, k, compactCount)])) as HHero["facts"],
      career: films.map(mark),
    };
  });

  const points: HPoint[] = summaries.map((s) => {
    const t = getTollyHero(s.slug);
    const films = ledger.byHero.get(s.slug) ?? [];
    return {
      s: s.slug,
      n: s.name,
      img: s.img,
      rank: s.qualified ? s.rank : null,
      films: s.films,
      judged: s.judged,
      hits: s.hits,
      filmScore: s.qualified ? (t?.filmIndex ?? null) : null,
      fame: s.qualified ? (t?.fame ?? null) : null,
      last5: films.slice(-5).map(mark),
      ...formOf(films),
    };
  });

  const dirFilms = (d: Director) => directorFilms(d, ledger);
  // Every ranked director: the home table sorts them like the heroes (box office, hit %, hits, form).
  const dirs: HDirector[] = directors.filter((d) => d.ranked).map((d) => directorRow(d, ledger));

  const top = (f: FilmAtom): HTopFilm => ({
    ...mark(f),
    b: f.budget,
    sc: f.score,
    h: f.heroes.map((h) => ({ s: h.slug, n: h.name, img: img(h.slug) })),
    dir: f.director?.name ?? null,
    ds: f.director?.slug ?? null,
  });
  // Telugu-made films with a Telugu lead: the same universe and ranks as every film page (lib/film-rank).
  const telugu = await teluguFilms();
  const loved = (await lovedFilms()).slice(0, 10).map(top);
  lovedRank(loved, (f) => f.sc);
  const biggest = telugu.filter((f) => f.gross !== null).sort((a, b) => (b.gross as number) - (a.gross as number)).slice(0, 10).map(top);
  lovedRank(biggest, (f) => f.g);

  /* This Friday: releases from a few weeks before the data date on; the client picks the weeks from today. */
  const match = castMatcher(new Map(summaries.map((s) => [s.slug, s.name])));
  const dirBySlug = new Map(directors.map((d) => [d.slug, d]));
  const friHeroes: Record<string, FriHero> = {};
  const friDirs: Record<string, FriDirector> = {};
  const films: FriFilm[] = upcomingReleases(21).map((r) => {
    const year = r.year;
    const key = slugify(`${r.title}-${year}`);
    const heroSlugs = [...new Set(r.cast.map(match).filter((x): x is string => !!x))];
    for (const hs of heroSlugs) {
      if (friHeroes[hs]) continue;
      const s = bySlug.get(hs);
      const t = getTollyHero(hs);
      const list = (ledger.byHero.get(hs) ?? []).filter((f) => f.date !== r.date);
      friHeroes[hs] = {
        s: hs,
        n: s?.name ?? hs,
        img: img(hs),
        rank: s?.qualified ? (t?.rank ?? null) : null,
        idx: s?.qualified ? (t?.index ?? null) : null,
        last5: list.slice(-5).map(mark),
        hits: list.filter(countsInRate).filter(isHit).length,
        judged: list.filter(countsInRate).length,
        run: longestStreak(list).length,
      };
    }
    const ds = directorSlug(r.director);
    const d = ds ? dirBySlug.get(ds) : undefined;
    if (r.director && !friDirs[r.director]) {
      const dl = d ? dirFilms(d).filter((f) => f.date !== r.date) : [];
      friDirs[r.director] = {
        s: d ? d.slug : null,
        n: d?.name ?? r.director,
        img: d ? directorPhoto(d.slug) : null,
        rank: d?.rank ?? null,
        hits: dl.filter(countsInRate).filter(isHit).length,
        judged: dl.filter(countsInRate).length,
        films: dl.length,
        last5: dl.slice(-5).map(mark),
      };
    }
    const atom = ledger.bySlug.get(key) ?? null;
    const details = atom ? loaded.engine.films.get(atom.id)?.film.details : null;
    const pairs = d
      ? heroSlugs
          .map((hs) => {
            const together = (ledger.byHero.get(hs) ?? []).filter((f) => f.director?.slug === d.slug && f.date !== r.date);
            const j = together.filter(countsInRate);
            return { hero: hs, films: together.length, hits: j.filter(isHit).length, judged: j.length, list: together.slice(-4).map(mark) };
          })
          .filter((p) => p.films > 0)
      : [];
    return {
      key,
      t: r.title,
      d: r.date,
      kind: r.kind,
      lang: r.language,
      cast: r.cast.slice(0, 4),
      heroes: heroSlugs,
      dir: r.director,
      page: atom?.slug ?? null,
      genres: details?.genres?.slice(0, 3) ?? [],
      runtime: details?.runtimeMin ?? null,
      pairs,
    };
  });

  /* Announced for next year, from the films we found for the top 20 heroes but cannot count yet. */
  const nextYear = Number(releasesAsOf.slice(0, 4)) + 1;
  const announced: HAnnounced[] = [];
  const seen = new Set<string>();
  for (const h of heroes.filter((x) => x.rank <= 20)) {
    for (const e of await getHeroExcluded(h.s)) {
      if (e.year !== nextYear || !/not yet released/i.test(e.reason ?? "") || /[="]/.test(e.title)) continue;
      const t = cleanTitle(e.title);
      if (seen.has(t)) continue;
      seen.add(t);
      announced.push({ t, y: e.year, h: h.n, hs: h.s, img: h.img });
    }
  }

  cached = {
    asOf: tollyMeta.asOf,
    releasesAsOf,
    totals: { heroes: heroes.length, films: ledger.films.length },
    heroes,
    points,
    dirs,
    loved,
    biggest,
    friday: { films, heroes: friHeroes, directors: friDirs },
    announced: announced.slice(0, 8),
  };
  return cached;
}
