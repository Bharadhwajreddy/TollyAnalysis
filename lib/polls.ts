import "server-only";
import { slugify } from "@/lib/directors";
import { getLedger } from "@/lib/ledger";
import { releaseDates } from "@/lib/releases";

let known: Map<string, string | null> | null = null;

/** Films that can be voted on: every film in the release list and in the ledger, keyed by slug → release date. */
export async function pollFilms(): Promise<Map<string, string | null>> {
  if (known) return known;
  const m = new Map<string, string | null>();
  for (const f of (await getLedger()).films) m.set(f.slug, f.date ?? `${f.year}-01-01`);
  for (const [k, date] of releaseDates()) {
    const [title, year] = k.split("|");
    const s = slugify(`${title}-${year}`);
    if (!m.has(s) || date) m.set(s, date ?? m.get(s) ?? null);
  }
  known = m;
  return m;
}

/** Released when its date is today or earlier (IST, where the films open). Undated films count as not released. */
export function isReleased(date: string | null, now = new Date()): boolean {
  if (!date) return false;
  const ist = new Date(now.getTime() + 5.5 * 3600_000).toISOString().slice(0, 10);
  return date <= ist;
}
