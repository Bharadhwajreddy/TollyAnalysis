import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { OUT, VERD } from "@/components/home2/util";
import { verdictOf, recordOf } from "@/lib/calls";
import { HERO_PHOTOS } from "@/lib/constants/photos";
import { getHomeData } from "@/lib/home/data";
import type { HHero, PartKey } from "@/lib/home/types";
import { getLedger, isHit, countsInRate } from "@/lib/ledger";
import type { Outcome } from "@/lib/ledger-types";
import { getHeroSummaries } from "@/lib/ledger-rows";
import { pollFilms } from "@/lib/polls";
import { PREDICTIONS, type Prediction } from "@/lib/polls-shared";
import { getFilmPollStore, tallyPoll } from "@/lib/repositories/film-polls";
import { getTollyHero } from "@/lib/tolly/view";

/*
 * What each share card shows, from the same data as the pages. Verdicts are the editor-checked ones in the film
 * data; no ratings or vote counts from outside sources, and no Tolly Index weights.
 */

/** Image type from the file's first bytes (null when it is neither JPEG nor PNG, which the renderer reads). */
function sniff(b: Buffer): "image/jpeg" | "image/png" | null {
  if (b[0] === 0xff && b[1] === 0xd8) return "image/jpeg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  return null;
}

const photoCache = new Map<string, string | null>();

/**
 * A hero's free-licensed portrait (the same Wikimedia Commons file the site shows) as a data URI. Read from
 * public/ on disk; on a host where public/ is not beside the server, fetched from the site's own origin.
 */
export async function heroPhotoData(slug: string, origin?: string): Promise<string | null> {
  if (photoCache.has(slug)) return photoCache.get(slug)!;
  const file = HERO_PHOTOS[slug]?.file;
  let out: string | null = null;
  if (file && /^\/heroes\/[a-z0-9-]+\.(jpg|jpeg|png|webp)$/.test(file)) {
    let buf: Buffer | null = null;
    try {
      buf = await readFile(join(process.cwd(), "public", file));
    } catch {
      if (origin)
        try {
          const r = await fetch(new URL(file, origin));
          if (r.ok) buf = Buffer.from(await r.arrayBuffer());
        } catch {
          buf = null;
        }
    }
    const type = buf ? sniff(buf) : null;
    // Some portraits are PNGs saved as .jpg: the type comes from the bytes, not the name.
    if (buf && type) out = `data:${type};base64,${buf.toString("base64")}`;
  }
  photoCache.set(slug, out);
  return out;
}

export interface CardFilm {
  t: string;
  y: number;
  o: Outcome;
  /** Verdict as the site prints it (fine label when the trade gave one). */
  label: string;
}

const filmOf = (f: { t: string; y: number; o: Outcome; v: string | null }): CardFilm => ({ t: f.t, y: f.y, o: f.o, label: (f.v && VERD[f.v]) || OUT[f.o][1] });

export interface CardHero {
  s: string;
  n: string;
  photo: string | null;
  rank: number | null;
  idx: number | null;
  judged: number;
  hits: number;
  bb: number;
  last5: CardFilm[];
  parts: Record<PartKey, number | null>;
}

async function fromHome(h: HHero, origin?: string): Promise<CardHero> {
  return { s: h.s, n: h.n, photo: await heroPhotoData(h.s, origin), rank: h.rank, idx: h.idx, judged: h.judged, hits: h.hits, bb: h.bb, last5: h.last5.map(filmOf), parts: h.parts };
}

/** Any hero we track: ranked ones from the leaderboard, the rest from the film data (no score). */
export async function cardHero(slug: string, origin?: string): Promise<CardHero | null> {
  const home = await getHomeData();
  const h = home.heroes.find((x) => x.s === slug);
  if (h) return fromHome(h, origin);
  const s = (await getHeroSummaries()).find((x) => x.slug === slug);
  if (!s) return null;
  const films = (await getLedger()).byHero.get(slug) ?? [];
  const judged = films.filter(countsInRate);
  const t = getTollyHero(slug);
  return {
    s: slug,
    n: s.name,
    photo: await heroPhotoData(slug, origin),
    rank: s.qualified ? (t?.rank ?? null) : null,
    idx: s.qualified ? (t?.index ?? null) : null,
    judged: judged.length,
    hits: judged.filter(isHit).length,
    bb: judged.filter((f) => f.outcome === "blockbuster").length,
    last5: films.slice(-5).map((f) => filmOf({ t: f.title, y: f.year, o: f.outcome, v: f.verdict })),
    parts: { audience: null, boxoffice: null, recent: null, fame: null, career: null },
  };
}

export async function duelData(a: string, b: string, origin?: string) {
  const home = await getHomeData();
  const A = home.heroes.find((x) => x.s === a);
  const B = home.heroes.find((x) => x.s === b);
  if (!A || !B || a === b) return null;
  return { a: await fromHome(A, origin), b: await fromHome(B, origin) };
}

export async function top5Data(origin?: string) {
  const home = await getHomeData();
  return Promise.all(home.heroes.slice(0, 5).map((h) => fromHome(h, origin)));
}

export interface PollCardData {
  slug: string;
  title: string;
  date: string | null;
  total: number;
  counts: Record<Prediction, number>;
  verdict: Prediction | null;
  heroes: string[];
}

export async function pollData(slug: string): Promise<PollCardData | null> {
  const films = await pollFilms();
  if (!films.has(slug)) return null;
  const home = await getHomeData();
  const fri = home.friday.films.find((f) => f.key === slug);
  const atom = (await getLedger()).bySlug.get(slug);
  const title = fri?.t ?? atom?.title;
  if (!title) return null;
  const store = getFilmPollStore();
  const t = tallyPoll(slug, false, await store.votes(slug), []);
  const heroes = fri ? fri.heroes.map((h) => home.friday.heroes[h]?.n ?? h) : (atom?.heroes.map((h) => h.name) ?? []);
  return { slug, title, date: films.get(slug) ?? null, total: t.predict.total, counts: t.predict.counts, verdict: await verdictOf(slug), heroes };
}

export interface CalledCardData {
  nickname: string | null;
  right: number;
  settled: number;
  pending: number;
  points: number;
  best: number;
  streak: number;
  recent: { title: string; call: Prediction; verdict: Prediction; right: boolean }[];
}

/** A player's record for the "I called it" card, found by the public id (never the cookie value). */
export async function calledData(publicId: string): Promise<CalledCardData | null> {
  if (!/^[0-9a-f]{12}$/.test(publicId)) return null;
  const store = getFilmPollStore();
  const p = await store.playerByPublicId(publicId);
  if (!p) return null;
  const rec = await recordOf(p.deviceId);
  const ledger = await getLedger();
  const home = await getHomeData();
  const title = (slug: string) => home.friday.films.find((f) => f.key === slug)?.t ?? ledger.bySlug.get(slug)?.title ?? slug;
  const recent = rec.calls
    .filter((c) => c.verdict)
    .slice(-4)
    .reverse()
    .map((c) => ({ title: title(c.slug), call: c.value, verdict: c.verdict as Prediction, right: !!c.right }));
  return { nickname: p.nickname, right: rec.right, settled: rec.settled, pending: rec.pending, points: rec.points, best: rec.best, streak: rec.streak, recent };
}

export const PREDICTION_ORDER: readonly Prediction[] = [...PREDICTIONS].reverse();
