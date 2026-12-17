/**
 * Editor entries for the Friday hub (lib/data/friday/manual.csv), one fact per row. Checked here before use:
 * a row without a source link, or with a value we cannot read, is reported and left out. Nothing is guessed.
 *
 *   title,release_date,field,value,as_of,source_url,source_name,checked_on,notes
 *
 * field: budget | break_even | gross | ott | verdict | film | kind | director | cast | date
 * (docs/data-entry/FRIDAY-UPDATE.md explains each one).
 */
import { parseCsv } from "@/lib/csv";
import { type EditorRow, isResult, parseCrore } from "@/lib/friday/merge";
import type { FridayKind, Source } from "@/lib/friday/types";

/** Matching key for a film: title letters and digits, plus the release year. */
export const titleKey = (title: string, year: number | string) =>
  `${title
    .toLowerCase()
    .replace(/\(.*?\)/g, "")
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]/g, "")}|${year}`;

export const filmId = (title: string, year: number | string) =>
  `${title}-${year}`
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** A film an editor adds because no list carries it yet. */
export interface AddedFilm {
  title: string;
  date: string;
  kind: FridayKind;
  source: Source;
}

export interface EditorEntries {
  byFilm: Map<string, EditorRow[]>;
  added: AddedFilm[];
  problems: string[];
}

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const KINDS: FridayKind[] = ["theatrical", "ott", "dubbed"];

const outlet = (url: string, name: string) => {
  if (name) return name;
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "Editor source";
  }
};

export function parseEditorCsv(text: string): EditorEntries {
  const byFilm = new Map<string, EditorRow[]>();
  const added: AddedFilm[] = [];
  const problems: string[] = [];
  parseCsv(text).forEach((r, i) => {
    const line = `manual.csv row ${i + 2}`;
    const title = (r.title ?? "").trim();
    const release = (r.release_date ?? "").trim();
    const field = (r.field ?? "").trim().toLowerCase().replace(/[\s-]+/g, "_");
    const value = (r.value ?? "").trim();
    const url = (r.source_url ?? "").trim();
    if (!title && !field) return;
    if (!title || !ISO.test(release)) return void problems.push(`${line}: needs a title and a release_date (YYYY-MM-DD)`);
    if (!/^https?:\/\//.test(url)) return void problems.push(`${line} (${title}, ${field}): needs a source_url; not used`);
    const source: Source = { name: outlet(url, (r.source_name ?? "").trim()), url, via: null };
    const asOf = (r.as_of ?? "").trim();
    let row: EditorRow | null = null;
    switch (field) {
      case "budget":
      case "break_even": {
        const m = parseCrore(value);
        if (!m) return void problems.push(`${line} (${title}): "${value}" is not an amount in crore`);
        row = { field: field === "budget" ? "budget" : "breakEven", money: { ...m, source } };
        break;
      }
      case "gross": {
        const m = parseCrore(value);
        if (!m) return void problems.push(`${line} (${title}): "${value}" is not an amount in crore`);
        const dayN = Number((r.notes ?? "").match(/\bday\s*(\d{1,3})\b/i)?.[1] ?? NaN);
        if (!ISO.test(asOf)) return void problems.push(`${line} (${title}): a gross needs as_of, the date the total covers`);
        const day = Number.isFinite(dayN) ? dayN : Math.round((Date.parse(asOf) - Date.parse(release)) / 864e5) + 1;
        if (day < 1) return void problems.push(`${line} (${title}): as_of is before the release date`);
        row = { field: "gross", point: { date: asOf, day, grossCr: m.lowCr, scope: "worldwide", source, editor: true } };
        break;
      }
      case "ott":
        if (!value) return void problems.push(`${line} (${title}): ott needs the platform in value`);
        if (asOf && !ISO.test(asOf)) return void problems.push(`${line} (${title}): as_of "${asOf}" is not a date`);
        row = { field: "ott", ott: { date: asOf || null, platform: value, source } };
        break;
      case "verdict": {
        const v = value.toLowerCase().replace(/[\s-]+/g, "_");
        if (!isResult(v)) return void problems.push(`${line} (${title}): verdict "${value}" is not blockbuster, super_hit, hit, above_average, average, below_average, flop or disaster`);
        row = { field: "verdict", value: v, source };
        break;
      }
      case "film":
      case "kind": {
        const k = (value || "theatrical").toLowerCase() as FridayKind;
        if (!KINDS.includes(k)) return void problems.push(`${line} (${title}): kind "${value}" should be theatrical, ott or dubbed`);
        if (field === "film") added.push({ title, date: release, kind: k, source });
        row = { field: "kind", kind: k };
        break;
      }
      case "director":
        if (!value) return void problems.push(`${line} (${title}): director is empty`);
        row = { field: "director", director: value };
        break;
      case "cast":
        row = { field: "cast", cast: value.split(/\s*;\s*/).filter(Boolean) };
        break;
      case "date":
        if (!ISO.test(value)) return void problems.push(`${line} (${title}): date "${value}" is not YYYY-MM-DD`);
        row = { field: "date", date: value };
        break;
      default:
        return void problems.push(`${line} (${title}): unknown field "${r.field}"`);
    }
    const key = titleKey(title, release.slice(0, 4));
    byFilm.set(key, [...(byFilm.get(key) ?? []), row]);
  });
  return { byFilm, added, problems };
}
