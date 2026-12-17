/**
 * Callers' table nicknames: optional, chosen by the player, 2 to 20 characters. Letters (any script, Telugu
 * included), digits, spaces and . _ - only. No links, handles, emails or phone numbers (no personal data on a
 * public table), and no abuse in English, Telugu or Hindi, spelled straight or with l33t tricks.
 */

export const NICK_MIN = 2;
export const NICK_MAX = 20;

/** Matched anywhere in the squashed name (letters only, l33t undone, repeats collapsed). */
const ANYWHERE = [
  "fuck", "fuk", "shit", "bitch", "bastard", "cunt", "pussy", "slut", "whore", "asshole", "nigger", "nigga", "fagot",
  "retard", "rape", "porn", "boobs", "penis", "vagina", "dildo", "wank",
  // Telugu
  "dengu", "denga", "lanja", "lanj", "pooku", "puku", "modda", "sulli", "kojja", "lowda", "nakodaka", "nibaba",
  // Hindi
  "madarchod", "maderchod", "behenchod", "bhenchod", "benchod", "chutiya", "chutia", "chutiye", "chootiya", "chotiya", "chotia", "gaand", "gandu",
  "randi", "lavda", "lauda", "loda", "bhosdi", "bosdi", "harami", "kamina",
];
/** Too short to match inside other words: only as a whole word. */
const WHOLE = ["sex", "ass", "dick", "cock", "fag", "mc", "bc", "bsdk", "mf", "wtf", "kutta", "kutte", "lund", "tits"];
/** Names that would pass for the site itself. */
const RESERVED = ["admin", "moderator", "official", "tollyanalysis", "tollywoodanalysis", "editor", "support"];

const LEET: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "8": "b", "@": "a", $: "s", "!": "i", "|": "i" };

/** Lowercase Latin letters only, l33t undone and repeated letters collapsed ("fuuuck", "f.u.c.k" → "fuck"). */
function squash(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[0134578@$!|]/g, (c) => LEET[c] ?? c)
    .replace(/[^a-z]/g, "")
    .replace(/(.)\1+/g, "$1");
}

const BAD_ANY = ANYWHERE.map(squash);
const BAD_WHOLE = WHOLE.map(squash);
const RESERVED_SQ = RESERVED.map(squash);

export type NickResult = { ok: true; value: string } | { ok: false; reason: string };

/** Tidy and check a nickname; the reasons are shown to the player as they are. */
export function checkNickname(raw: unknown): NickResult {
  if (typeof raw !== "string") return { ok: false, reason: "Type a nickname first." };
  const value = raw.normalize("NFKC").replace(/\s+/g, " ").trim();
  const len = [...value].length;
  if (len < NICK_MIN) return { ok: false, reason: `At least ${NICK_MIN} characters, bro.` };
  if (len > NICK_MAX) return { ok: false, reason: `Keep it to ${NICK_MAX} characters. It has to fit on the table.` };
  if (!/^[\p{L}\p{M}\p{N} ._-]+$/u.test(value)) return { ok: false, reason: "Letters, numbers, spaces, dots, dashes and underscores only." };
  if (!/[\p{L}]/u.test(value)) return { ok: false, reason: "Put at least one letter in it." };
  if (/\d{5,}/.test(value.replace(/[\s.-]/g, ""))) return { ok: false, reason: "No phone numbers or long digit strings. Keep it anonymous." };
  if (/(https?|www|\.com|\.in\b)/i.test(value)) return { ok: false, reason: "No links in a nickname." };
  const flat = squash(value);
  const words = value
    .toLowerCase()
    .split(/[\s._-]+/)
    .map(squash)
    .filter(Boolean);
  if (BAD_ANY.some((w) => flat.includes(w)) || words.some((w) => BAD_WHOLE.includes(w))) return { ok: false, reason: "Keep it clean. Pick another one." };
  if (RESERVED_SQ.some((w) => flat.includes(w))) return { ok: false, reason: "That one sounds like us. Pick another." };
  return { ok: true, value };
}
