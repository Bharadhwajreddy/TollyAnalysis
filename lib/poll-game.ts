/**
 * The poll as a game ("You called it"): which films get a poll, how a call is settled against the verdict, and
 * how calls turn into points, streaks and a callers' table. Pure and client-safe: the server feeds it the
 * releases, the verdicts and the votes.
 */
import type { Prediction } from "@/lib/polls-shared";

/** The four calls, worst to best (the eight trade verdicts collapse onto these). */
export const CALLS: readonly Prediction[] = ["flop", "average", "hit", "blockbuster"];
export const CALL_LABEL: Record<Prediction, string> = { flop: "Flop", average: "Average", hit: "Hit", blockbuster: "Blockbuster" };
export const POLL_QUESTION = "Hit or flop?";

/** Points for a right call, and the extra for every right call that extends a streak (2 in a row and up). */
export const POINTS_RIGHT = 10;
export const POINTS_STREAK = 5;

const FINE: Record<string, Prediction> = {
  blockbuster: "blockbuster",
  super_hit: "hit",
  hit: "hit",
  above_average: "average",
  average: "average",
  below_average: "average",
  flop: "flop",
  disaster: "flop",
};

/**
 * The editor-checked verdict collapsed onto the four calls: super hit counts as Hit, above and below average as
 * Average, disaster as Flop. No verdict yet (or too recent, or straight to OTT): null, so the call stays open.
 */
export function collapseVerdict(verdict: string | null | undefined, outcome?: string | null): Prediction | null {
  if (verdict && FINE[verdict]) return FINE[verdict];
  if (outcome && FINE[outcome]) return FINE[outcome];
  return null;
}

/* ───────────── which films get a poll ───────────── */

export interface PollRelease {
  slug: string;
  title: string;
  date: string;
  kind: "theatrical" | "ott" | "dubbed";
  /** Slugs of the heroes we track in the cast. */
  heroes: string[];
}

export interface PollDef extends PollRelease {
  /** The Friday whose week (Tuesday to Monday) holds the release. */
  fri: string;
  question: string;
  /** A tracked hero, in theatres: the films the group chat actually fights over. */
  big: boolean;
  /** Still open for calls: the film has not opened yet (release day closes it, India time). */
  open: boolean;
}

const DAY = 864e5;
const d0 = (iso: string) => new Date(`${iso}T00:00:00Z`);
const iso = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (day: string, n: number) => iso(new Date(d0(day).getTime() + n * DAY));

/** The Friday of the release week (Tuesday to Monday), so a Thursday opener belongs to that Friday. */
export function fridayOf(day: string): string {
  const toFri = (5 - d0(day).getUTCDay() + 7) % 7;
  return addDays(day, toFri <= 3 ? toFri : toFri - 7);
}

/**
 * Polls for the next few Fridays, generated from the releases: every theatrical film plus any film with a hero
 * we track (dubbed ones included), from `weeksBack` Fridays ago (closed, waiting for or holding a verdict) to
 * `weeksAhead` Fridays on (open). Direct-to-OTT films without a tracked hero are left out: no box office to call.
 * Big releases first within a week, then by date and title.
 */
export function generatePolls(releases: PollRelease[], opts: { today: string; weeksAhead?: number; weeksBack?: number }): PollDef[] {
  const now = fridayOf(opts.today);
  const from = addDays(now, -7 * (opts.weeksBack ?? 3) - 3);
  const to = addDays(now, 7 * (opts.weeksAhead ?? 4) + 3);
  const seen = new Set<string>();
  const out: PollDef[] = [];
  for (const r of releases) {
    if (r.date < from || r.date > to || seen.has(r.slug)) continue;
    if (r.kind !== "theatrical" && r.heroes.length === 0) continue;
    seen.add(r.slug);
    out.push({ ...r, fri: fridayOf(r.date), question: POLL_QUESTION, big: r.heroes.length > 0 && r.kind !== "ott", open: r.date > opts.today });
  }
  return out.sort((a, b) => a.fri.localeCompare(b.fri) || Number(b.big) - Number(a.big) || a.date.localeCompare(b.date) || a.title.localeCompare(b.title));
}

/* ───────────── scoring ───────────── */

export interface Call {
  slug: string;
  /** Release date: calls settle in release order, which is what a streak follows. */
  date: string | null;
  value: Prediction;
}

export interface SettledCall extends Call {
  verdict: Prediction | null;
  right: boolean | null;
}

export interface CallRecord {
  /** Calls on films that have a verdict. */
  settled: number;
  right: number;
  /** Calls still waiting on a verdict. */
  pending: number;
  points: number;
  /** Right calls in a row, up to the latest settled one. */
  streak: number;
  best: number;
  calls: SettledCall[];
}

/** Settle one player's calls against the verdicts (slug → collapsed verdict; missing = not called yet). */
export function scoreCalls(calls: Call[], verdicts: ReadonlyMap<string, Prediction>): CallRecord {
  const ordered = [...calls].sort((a, b) => (a.date ?? "9999").localeCompare(b.date ?? "9999") || a.slug.localeCompare(b.slug));
  let settled = 0;
  let right = 0;
  let points = 0;
  let run = 0;
  let best = 0;
  const out: SettledCall[] = [];
  for (const c of ordered) {
    const verdict = verdicts.get(c.slug) ?? null;
    if (!verdict) {
      out.push({ ...c, verdict: null, right: null });
      continue;
    }
    settled++;
    const ok = verdict === c.value;
    if (ok) {
      right++;
      run++;
      points += POINTS_RIGHT + (run > 1 ? POINTS_STREAK : 0);
      best = Math.max(best, run);
    } else run = 0;
    out.push({ ...c, verdict, right: ok });
  }
  return { settled, right, pending: ordered.length - settled, points, streak: run, best, calls: out };
}

/** "3/4 calls right", or what to say before the first verdict lands. */
export function callsLine(r: Pick<CallRecord, "settled" | "right" | "pending">): string {
  if (r.settled) return `${r.right}/${r.settled} calls right`;
  if (r.pending) return `${r.pending} ${r.pending === 1 ? "call" : "calls"} waiting for the verdict`;
  return "No calls yet";
}

export interface Standing {
  publicId: string;
  nickname: string | null;
  points: number;
  right: number;
  settled: number;
  best: number;
}

/**
 * The callers' table: players with at least one right call, by points, then right calls, then fewer misses.
 * Ties share a rank (1, 2, 2, 4).
 */
export function leaderboard(rows: Standing[], limit = 20): (Standing & { rank: number })[] {
  const list = rows
    .filter((r) => r.right > 0)
    .sort((a, b) => b.points - a.points || b.right - a.right || a.settled - b.settled || a.publicId.localeCompare(b.publicId));
  const out: (Standing & { rank: number })[] = [];
  list.forEach((r, i) => {
    const p = out[i - 1];
    const tie = p && p.points === r.points && p.right === r.right && p.settled === r.settled;
    out.push({ ...r, rank: tie ? p.rank : i + 1 });
  });
  return out.slice(0, limit);
}
