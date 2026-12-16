/**
 * Checks a sentence quoted from a source (a Wikipedia verdict line) before we show it.
 *
 * Wikipedia writes money with templates ({{INRConvert|216|c}}, {{INR}}60 crore). An older import dropped
 * some of them, leaving lines like "grossing a total of crore". A quote with a hole in it looks fake, so
 * such a sentence is hidden and the page says who reported the verdict instead. Sentences cut at the
 * import's length limit are trimmed back to the last clause and end in "…".
 */

const MONEY_WORD = /\b(crores?|lakhs?|million|billion)\b/gi;
/** Words that may stand in for the number right before a money word ("a hundred crore", "3+ crore"). */
const NUMBERISH = /(\d[\d.,]*\+?|hundreds?|thousands?|few|several|many|multi|\d+[-–]\d+)$/i;

/** The import cut sentences at 280 characters; a longer line without an ending was cut mid-thought. */
const CUT_AT = 270;
const ENDS = /[.!?।"”’)\]…]$/;

/** A word that needs an amount after it, straight followed by a word or mark that cannot be that amount. */
const HOLE =
  /\b(?:grossing|grossed|earning|earned|collecting|collected|estimated|totall?ing|totall?ed|net income of|share of|budget of|total of|loss of|over|around|nearly|approximately|about|than|of|to)\s*(?:[,.;:)]|(?:worldwide|on|against|from|in|at|and|with|making|becoming|emerging)\b(?!\s*(?:₹|Rs\b|US\$|\$|\d)))/i;

/** A dropped number: what is wrong with the sentence, or null. Spacing slips are not holes (tidyQuote fixes them). */
function holeIn(t: string): string | null {
  for (const m of t.matchAll(MONEY_WORD)) {
    const before = t.slice(0, m.index).replace(/[\s₹$]+$/, "");
    const prev = (/[^\s(]*$/.exec(before)?.[0] ?? "").replace(/^(?:₹|Rs\.?|US\$|\$)/, "").replace(/[-–]$/, "");
    if (!NUMBERISH.test(prev)) return `"${m[0]}" with no number before it`;
  }
  if (/(?:₹|\bRs\.?|\bUS\$|\bINR\b)(?!\s*\d)/.test(t)) return "currency sign with no number";
  if (/\(\s*[,;:–-]?\s*\)/.test(t)) return "empty parentheses";
  const h = HOLE.exec(t);
  if (h) return `"${h[0].trim()}" with nothing in between`;
  return null;
}

/** What is wrong with a quoted sentence as shown, or null when it reads cleanly. */
export function quoteProblem(s: string): string | null {
  const t = s.trim();
  if (!t) return "empty";
  const hole = holeIn(t);
  if (hole) return hole;
  if (/\S {2,}\S/.test(t)) return "double space";
  if (/\s[,.;:](?!\d)/.test(t)) return "space before punctuation";
  if (/^[a-z]/.test(t)) return "starts mid-sentence";
  if (/[a-z]{2}[.!?][A-Z]/.test(t)) return "sentences run together";
  if (/[{}[\]|]|&nbsp;|<\/?\w/.test(t)) return "leftover markup";
  if (t.length >= CUT_AT && !ENDS.test(t)) return "cut off mid-sentence";
  return null;
}


/**
 * The sentence ready to quote, or null when it should not be shown. A sentence cut at the length limit
 * keeps its complete clauses and ends in "…"; one with a hole in it (a dropped number) is refused.
 */
export function tidyQuote(s: string | null | undefined): string | null {
  if (!s) return null;
  let t = s.trim().replace(/^"|"$/g, "");
  if (t.length >= CUT_AT && !ENDS.test(t)) {
    const at = Math.max(t.lastIndexOf(", "), t.lastIndexOf("; "));
    if (at < 80) return null;
    t = `${t.slice(0, at)}…`;
  }
  // A hole decides before the spacing is tidied: "grossing over on a budget of ." must not pass as clean.
  if (holeIn(t)) return null;
  t = t.replace(/\s+([,.;:])(?!\d)/g, "$1").replace(/ {2,}/g, " ");
  return quoteProblem(t) ? null : t;
}
