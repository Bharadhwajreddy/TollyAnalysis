/**
 * Reads box-office facts from a film's English Wikipedia article (wikitext): the infobox budget and gross, the
 * running totals its "Box office" section reports (opening day, opening weekend, "in N days"), and the streaming
 * date and platform. Every figure keeps the reference it was cited to. Conservative on purpose: a sentence that
 * does not say worldwide (or gives no region at all), or that we cannot place on a day, is skipped, never guessed.
 */
import { addDays, daysBetween, parseCrore } from "@/lib/friday/merge";
import type { DayPoint, Money, Ott, Source } from "@/lib/friday/types";
import { infoboxField, plainText, splitTop } from "@/lib/import/wikitext";

export const wikiUrl = (title: string) => `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, "_"))}`;

interface Ref {
  url: string | null;
  site: string | null;
  date: string | null;
  title?: string | null;
}

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];

/** "5 December 2026", "December 5, 2026", "2026-12-05" → ISO; null otherwise. */
export function parseDate(s: string, fallbackYear?: number): string | null {
  const t = s.trim();
  let m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t);
  if (m) return t;
  const pad = (n: number) => String(n).padStart(2, "0");
  m = /(\d{1,2})\s+([A-Za-z]+),?\s*(\d{4})?/.exec(t);
  if (m) {
    const mi = MONTHS.findIndex((x) => x.startsWith(m![2].toLowerCase().slice(0, 3)));
    const y = m[3] ? Number(m[3]) : fallbackYear;
    if (mi >= 0 && y && m[2].length >= 3) return `${y}-${pad(mi + 1)}-${pad(Number(m[1]))}`;
  }
  m = /([A-Za-z]+)\s+(\d{1,2}),?\s*(\d{4})?/.exec(t);
  if (m) {
    const mi = MONTHS.findIndex((x) => x.startsWith(m![1].toLowerCase().slice(0, 3)));
    const y = m[3] ? Number(m[3]) : fallbackYear;
    if (mi >= 0 && y && m[1].length >= 3) return `${y}-${pad(mi + 1)}-${pad(Number(m[2]))}`;
  }
  return null;
}

/** Template parameters of a cite template: url, website/work/publisher, date (falls back to access-date), title. */
function citeParams(body: string): Ref {
  const inner = body.trim().replace(/^\{\{/, "").replace(/\}\}\s*$/, "");
  const params = new Map<string, string>();
  for (const part of splitTop(inner, "|").slice(1)) {
    const eq = part.indexOf("=");
    if (eq > 0) params.set(part.slice(0, eq).trim().toLowerCase(), part.slice(eq + 1).trim());
  }
  const get = (...keys: string[]) => {
    for (const k of keys) {
      const v = params.get(k);
      if (v) return v;
    }
    return null;
  };
  const site = get("website", "work", "publisher", "newspaper", "agency");
  const date = get("date", "access-date", "accessdate");
  const bare = /https?:\/\/[^\s|\]}<]+/.exec(body);
  const title = get("title");
  return { url: get("url") ?? (bare ? bare[0] : null), site: site ? plainText(site) || null : null, date: date ? parseDate(date) : null, title: title ? plainText(title) : null };
}

/** Every named reference in the article, so `<ref name="x" />` can be resolved to its full citation. */
export function refIndex(raw: string): Map<string, Ref> {
  const out = new Map<string, Ref>();
  for (const m of raw.matchAll(/<ref\s+name\s*=\s*"?([^">/]+?)"?\s*>([\s\S]*?)<\/ref>/gi)) out.set(m[1].trim(), citeParams(m[2]));
  return out;
}

/** The first reference in a piece of wikitext, resolved. */
function firstRef(text: string, refs: Map<string, Ref>): Ref | null {
  const m = /<ref(?:\s+name\s*=\s*"?([^">/]+?)"?)?\s*(\/>|>([\s\S]*?)<\/ref>)/i.exec(text);
  if (!m) return null;
  if (m[3] !== undefined) return citeParams(m[3]);
  return m[1] ? (refs.get(m[1].trim()) ?? null) : null;
}

const hostName = (url: string | null) => {
  if (!url) return null;
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
};

function sourceOf(ref: Ref | null, article: string): Source {
  const via = wikiUrl(article);
  if (!ref || !ref.url) return { name: `Wikipedia: ${article}`, url: via, via: null };
  return { name: ref.site ?? hostName(ref.url) ?? "Report", url: ref.url, via };
}

/** "₹55–60 crore" in plain text → a range. Only rupee crore/lakh amounts count. */
const AMOUNT = /₹\s*(\d[\d,]*(?:\.\d+)?)\s*(?:(?:–|-|to)\s*(?:₹\s*)?(\d[\d,]*(?:\.\d+)?))?\s*(crore|lakh)/gi;
function amountIn(text: string): { lowCr: number; highCr: number } | null {
  const m = new RegExp(AMOUNT.source, "i").exec(text);
  return m ? parseCrore(`${m[1]}${m[2] ? `-${m[2]}` : ""} ${m[3]}`) : null;
}

/** Infobox money field (budget or gross) with the reference it cites. */
export function infoboxMoney(raw: string, field: "budget" | "gross", article: string): Money | null {
  const v = infoboxField(raw, field);
  if (!v) return null;
  const refs = refIndex(raw);
  const amt = amountIn(plainText(v));
  if (!amt) return null;
  return { ...amt, source: sourceOf(firstRef(v, refs), article) };
}

/** A section's wikitext by heading ("Box office", "Home media"), up to the next heading of the same or higher level. */
export function section(raw: string, heading: RegExp): string | null {
  const lines = raw.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const h = /^(=+)\s*(.*?)\s*\1\s*$/.exec(lines[i]);
    if (!h || !heading.test(h[2])) continue;
    const level = h[1].length;
    const body: string[] = [];
    for (let j = i + 1; j < lines.length; j++) {
      const n = /^(=+)\s*.*?\s*\1\s*$/.exec(lines[j]);
      if (n && n[1].length <= level) break;
      body.push(lines[j]);
    }
    return body.join("\n");
  }
  return null;
}

/**
 * Sentences of a section, each with the reference that supports it: its own, or (Wikipedia style) the next one
 * later in the same paragraph.
 */
function sentences(text: string, refs: Map<string, Ref>): { text: string; ref: Ref | null }[] {
  const found: string[] = [];
  const marked = text.replace(/<ref[^>]*\/>|<ref[^>]*>[\s\S]*?<\/ref>/gi, (m) => {
    found.push(m);
    return `⟦${found.length - 1}⟧`;
  });
  const out: { text: string; ref: Ref | null }[] = [];
  for (const para of marked.split(/\n+/)) {
    const list = para
      .split(/(?<=\.(?:⟦\d+⟧)*)\s+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => {
        const ids = [...s.matchAll(/⟦(\d+)⟧/g)].map((m) => Number(m[1]));
        return { text: plainText(s.replace(/⟦\d+⟧/g, "")), ref: ids.length ? firstRef(found[ids[0]], refs) : null };
      });
    for (let i = list.length - 2; i >= 0; i--) if (!list[i].ref) list[i].ref = list[i + 1].ref;
    out.push(...list);
  }
  return out;
}

const ORD: Record<string, number> = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9, tenth: 10, eleventh: 11, twelfth: 12, thirteenth: 13, fourteenth: 14, fifteenth: 15 };
const num = (s: string) => (/^\d+$/.test(s) ? Number(s) : (ORD[s.toLowerCase()] ?? null));

/** The day of the run a sentence's figure covers, from its wording; null when it does not say. */
export function dayOf(text: string, release: string): number | null {
  const t = text.toLowerCase();
  const weekendEnd = () => {
    // Opening weekend runs to the first Sunday (a Thursday opening has a four-day weekend).
    const dow = new Date(`${release}T00:00:00Z`).getUTCDay();
    return ((7 - dow) % 7) + 1;
  };
  let m = /\((\d+)[- ]days?\)|(\d+)-day (?:weekend|run|total|extended weekend)/.exec(t);
  if (m) return Number(m[1] ?? m[2]);
  if (/opening[- ]day|first day|day one|day 1\b|release day/.test(t)) return 1;
  if (/(?:opening|first) weekend/.test(t)) return weekendEnd();
  if (/second weekend/.test(t)) return weekendEnd() + 7;
  if (/(?:opening|first) week\b/.test(t)) return 7;
  if (/second week\b/.test(t)) return 14;
  m = /\b(?:in|within|after|over|across)\s+(?:its\s+|the\s+)?(?:first\s+)?(\d+|[a-z]+)\s+days\b/.exec(t);
  if (m && num(m[1])) return num(m[1]);
  m = /\b(?:on|by|in)\s+(?:its|the)\s+([a-z]+|\d+(?:st|nd|rd|th))\s+day\b/.exec(t);
  if (m) {
    const n = num(m[1]) ?? num(m[1].replace(/(?<=\d)(st|nd|rd|th)$/, ""));
    if (n) return n;
  }
  m = /\bday\s+(\d+)\b/.exec(t);
  if (m) return Number(m[1]);
  return null;
}

const WORLD = /\b(world ?wide|global(?:ly)?|across the world|all over the world)\b/i;
/** Wording that limits a figure to a region or to net/share: such figures are not a worldwide gross. */
const LIMITED = /\b(india|indian|domestic|net\b|nett|share|overseas|international|north america|usa?\b|united states|u\.s\.|uk\b|australia|andhra|telangana|nizam|ceeded|karnataka|tamil nadu|kerala|hindi belt)\b/i;

/** Running totals from the "Box office" section: one point per sentence that gives a worldwide gross on a known day. */
export function boxOfficePoints(raw: string, release: string, article: string): DayPoint[] {
  const body = section(raw, /^box[- ]office$/i);
  if (!body) return [];
  const refs = refIndex(raw);
  const out: DayPoint[] = [];
  for (const s of sentences(body, refs)) {
    const amounts = [...s.text.matchAll(AMOUNT)];
    if (!amounts.length) continue;
    let pickFrom: string | null = null;
    let scope: DayPoint["scope"] = "worldwide";
    const w = WORLD.exec(s.text);
    if (w) {
      // The amount that follows the "worldwide"/"global" wording ("…total global opening-day box office reached ₹18.27 crore").
      pickFrom = s.text.slice(w.index);
    } else if (amounts.length === 1 && /\bgross/i.test(s.text) && !LIMITED.test(s.text)) {
      pickFrom = s.text;
      scope = "unstated";
    }
    if (!pickFrom) continue;
    const amt = amountIn(pickFrom);
    if (!amt) continue;
    // A figure tied to a region after the world wording ("…global ₹X crore, including ₹Y crore in India") is fine: we took the first.
    const day = dayOf(s.text, release);
    if (day === null || day < 1 || day > 120) continue;
    out.push({ date: addDays(release, day - 1), day, grossCr: amt.lowCr, scope, source: sourceOf(s.ref, article) });
  }
  // One point per day: a later sentence about the same day (usually a correction) wins.
  const byDay = new Map(out.map((p) => [p.day, p]));
  return [...byDay.values()].sort((a, b) => (a.day ?? 0) - (b.day ?? 0));
}

/** "13 Days Total Worldwide Collections" (also in Telugu, "13 డేస్") or a "/13days-…" link: the day a cited report covers. */
function runDayOf(ref: Ref | null): number | null {
  if (!ref) return null;
  const m = /\b(\d{1,3})\s*(?:days?|డేస్)\b/i.exec(ref.title ?? "") ?? /\/(\d{1,3})-?days?-/i.exec(ref.url ?? "");
  const n = m ? Number(m[1]) : null;
  return n && n >= 1 && n <= 120 ? n : null;
}

/** The infobox gross as a running total, dated by its citation (a report date, so no day number). */
export function infoboxGrossPoint(raw: string, release: string, article: string, readOn: string): DayPoint | null {
  const v = infoboxField(raw, "gross");
  if (!v) return null;
  const amt = amountIn(plainText(v));
  if (!amt) return null;
  const ref = firstRef(v, refIndex(raw));
  const date = ref?.date && ref.date >= release ? ref.date : readOn;
  if (daysBetween(release, date) < 0) return null;
  const day = runDayOf(ref);
  // A report that names its day ("13 days total") is placed on that day; otherwise on its publication date.
  return { date: day ? addDays(release, day - 1) : date, day, grossCr: amt.lowCr, scope: "worldwide", source: sourceOf(ref, article) };
}

export const SERVICES: [RegExp, string][] = [
  [/amazon prime(?: video)?|prime video/i, "Prime Video"],
  [/netflix/i, "Netflix"],
  [/jio ?hotstar|disney\+? ?hotstar|\bhotstar/i, "JioHotstar"],
  [/zee5/i, "ZEE5"],
  [/sony ?liv/i, "SonyLIV"],
  [/etv win/i, "ETV Win"],
  [/\baha\b/i, "Aha"],
  [/sun nxt/i, "Sun NXT"],
];

/** Streaming date and platform from the "Home media" (or "Release") section; a rights deal alone gives the platform only. */
export function ottOf(raw: string, release: string, article: string): Ott | null {
  const body = section(raw, /^(home media|streaming|digital release|post-theatrical|ott)/i) ?? null;
  if (!body) return null;
  const refs = refIndex(raw);
  const year = Number(release.slice(0, 4));
  let rights: Ott | null = null;
  for (const s of sentences(body, refs)) {
    const svc = SERVICES.find(([re]) => re.test(s.text));
    if (!svc) continue;
    const streams = /\b(began streaming|started streaming|premiered on|premieres on|will premiere|will stream|set to stream|streaming (?:on|from)|available (?:to stream|for streaming)|released on)\b/i.test(s.text);
    const when = /\b(?:on|from)\s+((?:\d{1,2}\s+[A-Z][a-z]+(?:\s+\d{4})?)|(?:[A-Z][a-z]+\s+\d{1,2}(?:,?\s+\d{4})?))/.exec(s.text);
    let date = when ? parseDate(when[1], year) : null;
    // A date in January for a December film, written without a year, is next January.
    if (date && date < release && when && !/\d{4}/.test(when[1])) date = parseDate(when[1], year + 1);
    if (streams && date && date >= release) return { date, platform: svc[1], source: sourceOf(s.ref, article) };
    if (!rights && /\b(rights|acquired|bagged|deal)\b/i.test(s.text)) rights = { date: null, platform: svc[1], source: sourceOf(s.ref, article) };
  }
  return rights;
}
