/**
 * Parser for Wikipedia's "List of Telugu films of <year>" tables (CC BY-SA): title, release date, director,
 * cast, article link, and a direct-to-OTT flag from explicit wording. Shared by scripts/releases.mts (the
 * Releases page) and scripts/friday.mts (the Friday hub, which also reads next year's list).
 */
import { firstLink, parseWikitables, plainText } from "@/lib/import/wikitext";

export type ListKind = "theatrical" | "ott" | "dubbed";
export interface ListRelease {
  title: string;
  date: string | null;
  year: number;
  kind: ListKind;
  /** Original language for dubbed films. */
  language: string | null;
  director: string | null;
  cast: string[];
  wiki: string | null;
  source: "wikipedia-list" | "film-data" | "manual";
}

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const monthOf = (cell: string) => {
  const letters = plainText(cell).replace(/[^A-Za-z]/g, "").toUpperCase();
  const i = MONTHS.findIndex((m) => letters.startsWith(m));
  return i < 0 ? null : i + 1;
};
// Direct-to-OTT only on explicit wording in the row's references. Not enough on its own: a streaming service
// among the producers (ETV Win co-produced Little Hearts, a theatrical hit), or "OTT release" news, which is
// usually about the streaming date after a theatrical run.
const SERVICES = "Aha|'Aha'|Netflix|Amazon Prime(?: Video)?|Prime Video|ZEE5|Zee5|Disney\\+ ?Hotstar|Hotstar|SonyLIV|Sony LIV|ETV Win|JioCinema|JioHotstar";
const OTT = new RegExp(
  `direct[- ]to[- ](?:OTT|digital|streaming)|direct (?:OTT|digital|streaming)|skip(?:s|ped|ping)? (?:a |the )?theatrical|(?:premiere|release)s? directly on|(?:to|will) (?:premiere|release) on (?:${SERVICES})|premieres? on (?:${SERVICES})`,
  "i",
);
/** Wording that says the film was in theatres: overrides any OTT hint in the same row. */
const THEATRES = /\b(?:theatres|theaters|theatrical(?! rights)|big screens?|in cinemas|box office)\b/i;
const castOf = (cell: string) =>
  plainText(cell.replace(/\{\{\s*(?:hlist|ubl|unbulleted list|plainlist)\s*\|([^}]*)\}\}/gi, (_, x: string) => x.split("|").filter((p) => !/=/.test(p)).join(", ")))
    .split(/\s*,\s*|\s*\n\s*|\*\s*/)
    .map((x) => x.trim())
    .filter((x) => x && x.length < 60);
export const norm = (t: string) => t.toLowerCase().replace(/\(.*?\)/g, "").replace(/&/g, "and").replace(/[^a-z0-9]/g, "");

export function parseYear(year: number, text: string): ListRelease[] {
  const out: ListRelease[] = [];
  for (const t of parseWikitables(text)) {
    const h = t.headers.map((x) => x.toLowerCase().replace(/^[|\s]+/, "").trim());
    const ti = h.findIndex((x) => x === "title" || x === "film");
    const di = h.findIndex((x) => x.startsWith("director"));
    if (ti < 0 || di < 0 || !h.some((x) => x.startsWith("opening"))) continue;
    const ci = h.findIndex((x) => x.startsWith("cast") || x.startsWith("starring"));
    const oi = h.indexOf("opening");
    for (const row of t.rows) {
      const raw = row[ti] ?? "";
      const title = plainText(raw).replace(/†/g, "").trim();
      if (!title || /^(title|tba)$/i.test(title)) continue;
      const month = oi >= 0 ? monthOf(row[oi] ?? "") : null;
      const day = oi >= 0 ? Number(plainText(row[oi + 1] ?? "").replace(/\D/g, "")) || null : null;
      const date = month && day && day <= 31 ? `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}` : null;
      const link = firstLink(raw);
      out.push({
        title,
        date,
        year,
        kind: OTT.test(row.join(" ")) && !THEATRES.test(row.join(" ")) ? "ott" : "theatrical",
        language: null,
        director: plainText(row[di] ?? "") || null,
        cast: ci >= 0 ? castOf(row[ci] ?? "").slice(0, 6) : [],
        wiki: link ? link.target : null,
        source: "wikipedia-list",
      });
    }
  }
  return out;
}

