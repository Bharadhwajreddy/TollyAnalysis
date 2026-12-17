import "server-only";
import { heroThumb } from "@/components/hero/hero-avatar";
import { heroPhoto } from "@/lib/constants/photos";
import { directorPhoto } from "@/lib/director-photos";
import { getDirectors, type Director } from "@/lib/directors";
import { getLedger, isHit, isJudged, type FilmAtom } from "@/lib/ledger";
import type { DBRow } from "@/lib/director-board";
import type { HDirector, HFilm } from "@/lib/home/types";

/** One film as a result mark (the shape every ticket and tooltip uses). */
export const mark = (f: FilmAtom): HFilm => ({ s: f.slug, t: f.title, y: f.year, o: f.outcome, v: f.verdict, g: f.gross });
/** A hero's small round portrait, or null for a monogram. */
export const heroImg = (slug: string) => heroThumb(heroPhoto(slug));

type Ledger = Awaited<ReturnType<typeof getLedger>>;

/** A director's films as ledger atoms, oldest first. */
export const directorFilms = (d: Director, ledger: Ledger) => d.films.map((f) => ledger.byId.get(f.id)).filter((f): f is FilmAtom => !!f);

/** A director as a scorecard row (the home table and the directors page share it). */
export function directorRow(d: Director, ledger: Ledger): HDirector {
  const films = directorFilms(d, ledger);
  const big = d.biggest ? ledger.byId.get(d.biggest.id) : null;
  const recent = d.films.filter((f) => f.outcome !== "unknown").slice(-5);
  return {
    s: d.slug,
    n: d.name,
    img: directorPhoto(d.slug),
    rank: d.rank ?? 0,
    idx: d.index ?? 0,
    form: recent.filter((f) => f.outcome === "hit").length,
    formN: recent.length,
    films: d.films.length,
    judged: d.judged,
    hits: d.hits,
    rate: d.hitRate ?? 0,
    gross: d.totalGross,
    grossN: d.grossFilms,
    biggest: d.biggest ? { t: d.biggest.title, y: d.biggest.year, g: d.biggest.gross, s: big?.slug ?? null } : null,
    last5: films.slice(-5).map(mark),
    heroes: d.heroes.slice(0, 3).map((h) => ({ s: h.slug, n: h.name, img: heroImg(h.slug) })),
    first: d.firstYear,
    last: d.lastYear,
  };
}

/** Not ranked yet: fewer than four results. */
export interface UpDirector {
  s: string;
  n: string;
  img: string | null;
  films: number;
  judged: number;
  hits: number;
  first: number;
  last: number;
  last5: HFilm[];
  heroes: { s: string; n: string; img: string | null }[];
}

/** A ranked director with what the /directors filters and sorts need. */
export function boardRow(d: Director, ledger: Ledger): DBRow {
  const films = directorFilms(d, ledger);
  const scores = films.map((f) => f.score).filter((x): x is number => x !== null);
  const last = d.films[d.films.length - 1];
  return {
    ...directorRow(d, ledger),
    bb: d.blockbusters,
    score: scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : null,
    scoreN: scores.length,
    latest: { d: last.date ?? `${last.year}-07-01`, t: last.title, s: ledger.byId.get(last.id)?.slug ?? null },
    with: d.heroes.map((h) => [h.slug, h.films, h.hits]),
  };
}

export async function getDirectorBoard() {
  const [ledger, all] = await Promise.all([getLedger(), getDirectors()]);
  const ranked = all.filter((d) => d.ranked).map((d) => boardRow(d, ledger));
  // The heroes the "worked with" filter offers: everyone who has made a film with a ranked director.
  const heroNames = new Map<string, { s: string; n: string; dirs: number }>();
  for (const d of all.filter((x) => x.ranked))
    for (const h of d.heroes) {
      const e = heroNames.get(h.slug) ?? { s: h.slug, n: h.name, dirs: 0 };
      e.dirs++;
      heroNames.set(h.slug, e);
    }
  const heroes = [...heroNames.values()].sort((a, b) => a.n.localeCompare(b.n));
  const up: UpDirector[] = all
    .filter((d) => !d.ranked)
    .map((d) => {
      const films = directorFilms(d, ledger);
      const j = films.filter(isJudged);
      return {
        s: d.slug,
        n: d.name,
        img: directorPhoto(d.slug),
        films: films.length,
        judged: j.length,
        hits: j.filter(isHit).length,
        first: d.firstYear,
        last: d.lastYear,
        last5: films.slice(-5).map(mark),
        heroes: d.heroes.slice(0, 2).map((h) => ({ s: h.slug, n: h.name, img: heroImg(h.slug) })),
      };
    });
  return { ranked, heroes, up, total: all.length, films: all.reduce((s, d) => s + d.films.length, 0) };
}
