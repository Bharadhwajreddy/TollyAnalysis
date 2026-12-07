/** Client-safe shapes for the heroes list, the hero page and compare (built on the home page's shapes). */
import type { HFilm, HHero, PartKey } from "@/lib/home/types";

export type HeroGroup = "ranked" | "unranked" | "outside";

/** Career numbers every tracked hero has, ranked or not. */
export type HeroStats = Pick<HHero, "s" | "n" | "img" | "ind" | "debut" | "films" | "judged" | "hits" | "bb" | "flops" | "gross" | "grossN" | "big100" | "biggest" | "last5" | "form" | "formN" | "streak" | "career">;

/** A hero outside the ranking, with the plain reason why. */
export interface OtherHero extends HeroStats {
  group: Exclude<HeroGroup, "ranked">;
  why: string;
}

/** A film in a career, with its director (for compare's "directors in common"). */
export interface CFilm extends HFilm {
  d: string | null;
  ds: string | null;
}

/** Everything compare shows for one hero. */
export interface CHero extends Omit<HeroStats, "career"> {
  rank: number | null;
  idx: number | null;
  of: number;
  group: HeroGroup;
  why: string | null;
  parts: Record<PartKey, number | null> | null;
  facts: Record<PartKey, string | null> | null;
  career: CFilm[];
}

/** A hero in compare's pickers. */
export interface PickHero {
  s: string;
  n: string;
  rank: number | null;
  group: HeroGroup;
}

export const PARTS: [PartKey, string][] = [
  ["audience", "Audience"],
  ["boxoffice", "Box office"],
  ["recent", "Recent form"],
  ["fame", "Fame"],
  ["career", "Career"],
];
