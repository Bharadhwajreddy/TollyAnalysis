import type { HubWeek } from "@/lib/friday/data";

/**
 * A week's winner: the film with the top reported total, plus the gap to the next one. Totals can cover
 * different days of the run, so the card says which day each one is. Null when nobody has a total yet.
 */
export function weekWinner(week: Pick<HubWeek, "films">) {
  const ranked = week.films.filter((f) => f.latest).sort((a, b) => b.latest!.grossCr - a.latest!.grossCr || a.title.localeCompare(b.title));
  if (!ranked.length) return null;
  const [top, next] = ranked;
  return { f: top, next: next ?? null, lead: next ? Math.round((top.latest!.grossCr - next.latest!.grossCr) * 100) / 100 : null, field: ranked.length };
}
