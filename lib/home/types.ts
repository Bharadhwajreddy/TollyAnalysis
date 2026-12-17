/** Client-safe shapes for the home page (short keys keep the payload small). */
import type { Outcome } from "@/lib/ledger-types";

/** One film as a result mark: slug, title, year, outcome, fine verdict, reported gross (₹ crore). */
export interface HFilm {
  s: string | null;
  t: string;
  y: number;
  o: Outcome;
  v: string | null;
  g: number | null;
}

export type PartKey = "audience" | "boxoffice" | "recent" | "fame" | "career";

/** A ranked hero, with everything the leaderboard, head to head and wall show. */
export interface HHero {
  s: string;
  n: string;
  img: string | null;
  rank: number;
  idx: number;
  ind: string;
  debut: number | null;
  films: number;
  judged: number;
  hits: number;
  bb: number;
  flops: number;
  gross: number;
  grossN: number;
  big100: number;
  biggest: HFilm | null;
  last5: HFilm[];
  /** Hits among his last five films with a result, and how many that is (≤ 5). */
  form: number;
  formN: number;
  streak: number;
  parts: Record<PartKey, number | null>;
  facts: Record<PartKey, string | null>;
  career: HFilm[];
}

/** Any tracked hero, for the scatter (ranked or not). */
export interface HPoint {
  s: string;
  n: string;
  img: string | null;
  rank: number | null;
  films: number;
  judged: number;
  hits: number;
  filmScore: number | null;
  fame: number | null;
  last5: HFilm[];
  form: number;
  formN: number;
}

export interface HDirector {
  s: string;
  n: string;
  img: string | null;
  /** Place on the Director Index, and the index itself (one decimal). */
  rank: number;
  idx: number;
  /** Hits among his latest (up to) 5 films with a verdict, and how many that is. */
  form: number;
  formN: number;
  films: number;
  judged: number;
  hits: number;
  rate: number;
  gross: number;
  grossN: number;
  biggest: { t: string; y: number; g: number | null; s: string | null } | null;
  last5: HFilm[];
  heroes: { s: string; n: string; img: string | null }[];
  first: number;
  last: number;
}

export interface HTopFilm extends HFilm {
  /** Place in the list (competition rank from lib/rank: ties share a number). */
  rk?: number;
  b: number | null;
  sc: number | null;
  h: { s: string; n: string; img: string | null }[];
  dir: string | null;
  ds: string | null;
}

/** What the Friday card shows for a hero in an upcoming film. */
export interface FriHero {
  s: string;
  n: string;
  img: string | null;
  rank: number | null;
  idx: number | null;
  last5: HFilm[];
  hits: number;
  judged: number;
  run: number;
}

export interface FriDirector {
  s: string | null;
  n: string;
  img: string | null;
  rank: number | null;
  hits: number;
  judged: number;
  films: number;
  last5: HFilm[];
}

export interface FriPair {
  hero: string;
  films: number;
  hits: number;
  judged: number;
  list: HFilm[];
}

export interface FriFilm {
  /** Poll key: slug of title and year (the same rule as film pages). */
  key: string;
  t: string;
  d: string;
  kind: "theatrical" | "ott" | "dubbed";
  lang: string | null;
  cast: string[];
  heroes: string[];
  dir: string | null;
  /** Film page slug when the film is in our ledger. */
  page: string | null;
  genres: string[];
  runtime: number | null;
  pairs: FriPair[];
}

export interface HAnnounced {
  t: string;
  y: number;
  h: string;
  hs: string;
  img: string | null;
}

export interface HomeData {
  asOf: string;
  releasesAsOf: string;
  totals: { heroes: number; films: number };
  heroes: HHero[];
  points: HPoint[];
  dirs: HDirector[];
  loved: HTopFilm[];
  biggest: HTopFilm[];
  friday: { films: FriFilm[]; heroes: Record<string, FriHero>; directors: Record<string, FriDirector> };
  announced: HAnnounced[];
}
