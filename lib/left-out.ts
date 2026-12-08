/**
 * Why a film does not count for a hero, in a reader's words. The credit notes are written by the data checks
 * ("Excluded: billed #3 (supporting role)", "Excluded: no Telugu release found (notes: …)"); this folds them
 * into a handful of reasons a fan can follow. Client-safe and pure.
 */

export type LeftOutKind = "supporting" | "cameo" | "notStarring" | "otherVersion" | "notTelugu" | "unreleased" | "editorial";

export const LEFT_OUT_LABEL: Record<LeftOutKind, string> = {
  supporting: "Supporting role",
  cameo: "Cameo or guest role",
  notStarring: "Not in the starring cast",
  otherVersion: "Another language version of a film that counts",
  notTelugu: "Not released in Telugu",
  unreleased: "Not released yet",
  editorial: "Left out by our editors",
};

/** Display order: the most common reasons first. */
export const LEFT_OUT_ORDER: LeftOutKind[] = ["supporting", "cameo", "notStarring", "notTelugu", "otherVersion", "unreleased", "editorial"];

const LANG_FILM = /\b(?:tamil|kannada|malayalam|hindi|english|bengali|marathi|punjabi|odia|gujarati)\w* film\b/i;

export function leftOutKind(note: string | null | undefined, roleScope?: string): LeftOutKind {
  const n = (note ?? "").replace(/\(notes:.*\)/i, "");
  if (/version of .+ already counts/i.test(n)) return "otherVersion";
  if (/supporting|billed #\d|antagonist|villain/i.test(n)) return "supporting";
  if (/cameo|special|guest|voice|narrat/i.test(n)) return "cameo";
  if (/not listed in the film's starring/i.test(n)) return "notStarring";
  if (/no telugu release|not a telugu film/i.test(n) || LANG_FILM.test(n)) return "notTelugu";
  if (/not (?:yet )?released|unreleased|upcoming/i.test(n)) return "unreleased";
  if (/editorial/i.test(n)) return "editorial";
  if (roleScope === "cameo" || roleScope === "special_appearance") return "cameo";
  if (roleScope === "supporting") return "supporting";
  return "editorial";
}

/** The editors' own words for a one-off decision ("Hindi version of Ghazi, which already counts"), if any. */
export function leftOutDetail(note: string | null | undefined): string | null {
  const m = (note ?? "").replace(/\s*\(notes:.*\)\s*$/i, "").match(/Editorial:\s*(.+)$/i);
  return m ? m[1].trim() : null;
}
