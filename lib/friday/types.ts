/**
 * The Friday hub's data model (lib/data/friday/weeks.json, built by scripts/friday.mts). Client-safe types only.
 *
 * Every number carries its source. A value nobody has reported stays null: the page says so, it never guesses.
 */

export const FRIDAY_VERSION = 1;

/** Where a fact comes from: the outlet that reported it, and the page we read it on. */
export interface Source {
  /** Outlet or page name, e.g. "Zoom TV" or "Wikipedia: Vrushakarma". */
  name: string;
  /** Link to the report itself, when we have one. */
  url: string | null;
  /** The page that carried the report to us (usually the film's Wikipedia article). */
  via?: string | null;
}

/**
 * One reported running total. `grossCr` is the gross so far (in crore), not that day's takings.
 * `day` is the day of the run the figure covers (1 = release day) when the report says so; null when a report
 * only has a publication date.
 */
export interface DayPoint {
  date: string;
  day: number | null;
  grossCr: number;
  /** "worldwide" when the report says so; "unstated" when it gives a gross without saying where. */
  scope: "worldwide" | "unstated";
  source: Source;
  /** Set when an editor entered the point (lib/data/friday/manual.csv). */
  editor?: boolean;
}

/** A crore amount or range ("₹55–60 crore" is { lowCr: 55, highCr: 60 }). */
export interface Money {
  lowCr: number;
  highCr: number;
  source: Source;
}

export interface Ott {
  /** Streaming date; null when only the platform (the rights deal) is known. */
  date: string | null;
  platform: string;
  source: Source;
}

export type FridayKind = "theatrical" | "ott" | "dubbed";

export const RESULTS = ["blockbuster", "super_hit", "hit", "above_average", "average", "below_average", "flop", "disaster"] as const;
export type Result = (typeof RESULTS)[number];

/** Fields an editor can set in manual.csv. An editor's value always wins over a fetched one. */
export type EditorField = "budget" | "breakEven" | "ott" | "verdict" | "kind" | "director" | "cast" | "date";

export interface FridayFilm {
  /** slug of title and year, e.g. "vrushakarma-2026". */
  id: string;
  title: string;
  /** Release date in Telugu (YYYY-MM-DD). */
  date: string;
  kind: FridayKind;
  /** Original language of a dubbed film. */
  language: string | null;
  director: string | null;
  cast: string[];
  /** English Wikipedia article title, when the film has one. */
  wiki: string | null;
  /** Where the release date and cast come from. */
  listedBy: Source;
  budget: Money | null;
  /** The trade's break-even figure (worldwide gross needed), entered by an editor with a source. */
  breakEven: Money | null;
  /** Reported running totals, oldest first. */
  dayWise: DayPoint[];
  ott: Ott | null;
  /** The box-office verdict, once someone we trust has called it (editor entry with a source). */
  verdict: { value: Result; source: Source } | null;
  /** Fields set by an editor; the update script never overwrites them. */
  editor: EditorField[];
  /** The day this film's entry last changed. */
  updatedAt: string;
}

export interface FridayWeek {
  /** The Friday (YYYY-MM-DD). A week runs Monday to Sunday, so a Thursday or Saturday opening joins its Friday. */
  friday: string;
  films: FridayFilm[];
}

export interface FridayData {
  version: number;
  /** The last day the update ran (sources re-read). */
  checkedAt: string;
  /** The last day any entry changed. */
  updatedAt: string;
  sources: string[];
  weeks: FridayWeek[];
}
