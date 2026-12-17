/**
 * Friday hub: refreshes lib/data/friday/weeks.json, the films of the last five Fridays and the next four, with
 * their budgets, reported running totals, streaming dates and editor-checked verdicts.
 *
 * Sources (all public, all cited per figure):
 *   1. lib/data/releases/releases.json (npm run releases:update, run first by npm run friday:update): the release
 *      date, director, cast and Wikipedia article of every Telugu release this year.
 *   2. Wikipedia "List of Telugu films of <next year>", for upcoming Fridays across the new year.
 *   3. Each released film's English Wikipedia article: infobox budget and gross, the "Box office" section's
 *      opening-day / weekend / "N days" totals, and the "Home media" streaming date or platform. Every figure keeps
 *      the reference it is cited to on Wikipedia (Zoom TV, Cinema Express, T2BLive…), shown on the page.
 *   4. lib/data/friday/manual.csv: editor entries (docs/data-entry/FRIDAY-UPDATE.md). They always win and are never
 *      overwritten by a later run.
 *
 * Pages are read as raw wikitext from https://en.wikipedia.org/wiki/<Title>?action=raw (an allowed path in
 * Wikipedia's robots.txt), one request at a time, five seconds apart (its Crawl-delay), with a descriptive
 * user agent. Articles are cached for the day in .cache/friday/, so a second run the same day makes no requests.
 *
 * Usage: npx tsx scripts/friday.mts            (FRIDAY_TODAY=YYYY-MM-DD to pretend another day)
 *        npx tsx scripts/friday.mts --offline  (cache only; no network)
 */
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { boxOfficePoints, infoboxGrossPoint, infoboxMoney, ottOf, wikiUrl } from "@/lib/friday/extract";
import { parseEditorCsv, filmId, titleKey } from "@/lib/friday/manual";
import { addDays, type Fetched, fridayOf, fridaysBetween, mergeFilm } from "@/lib/friday/merge";
import { FRIDAY_VERSION, type FridayData, type FridayFilm, type FridayWeek, type Source } from "@/lib/friday/types";
import { type ListRelease, parseYear } from "@/lib/import/telugu-list";

const UA = `TollywoodAnalysis/0.3 (research project; https://github.com/Bharadhwajreddy/TollyAnalysis${process.env.TOLLY_CONTACT ? `; ${process.env.TOLLY_CONTACT}` : ""})`;
const OUT = "lib/data/friday/weeks.json";
const MANUAL = "lib/data/friday/manual.csv";
const RELEASES = "lib/data/releases/releases.json";
const CACHE = ".cache/friday";
const DELAY_MS = 5000;
const offline = process.argv.includes("--offline");
const todayIST = () => new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10);
const TODAY = process.env.FRIDAY_TODAY && /^\d{4}-\d{2}-\d{2}$/.test(process.env.FRIDAY_TODAY) ? process.env.FRIDAY_TODAY : todayIST();
const WEEKS_BACK = 5;
const WEEKS_AHEAD = 4;
mkdirSync(`${CACHE}/articles`, { recursive: true });

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
let lastRequest = 0;
let requests = 0;

/** Raw wikitext of a page (following one redirect), cached for the day. Null when the page does not exist. */
async function raw(title: string, hops = 0): Promise<string | null> {
  const file = `${CACHE}/articles/${title.replace(/[^A-Za-z0-9._-]+/g, "_")}.wiki`;
  const fresh = existsSync(file) && new Date(statSync(file).mtimeMs + 5.5 * 3600_000).toISOString().slice(0, 10) === todayIST();
  if (existsSync(file) && (fresh || offline)) return readFileSync(file, "utf8") || null;
  if (offline) return null;
  const wait = lastRequest + DELAY_MS - Date.now();
  if (wait > 0) await sleep(wait);
  for (let i = 0; i < 4; i++) {
    lastRequest = Date.now();
    requests++;
    const res = await fetch(`${wikiUrl(title)}?action=raw`, { headers: { "user-agent": UA } });
    if (res.status === 404) {
      writeFileSync(file, "");
      return null;
    }
    if (res.ok) {
      const text = await res.text();
      const redirect = /^#REDIRECT\s*\[\[([^\]#|]+)/i.exec(text);
      if (redirect && hops < 2) return raw(redirect[1].trim(), hops + 1);
      writeFileSync(file, text);
      return text;
    }
    await sleep(DELAY_MS * 2 ** (i + 1));
  }
  console.log(`  ! could not read "${title}"; keeping what we had`);
  return existsSync(file) ? readFileSync(file, "utf8") || null : null;
}

// ── The window: five Fridays back, four ahead ──
const fridays = fridaysBetween(addDays(TODAY, -7 * WEEKS_BACK), addDays(TODAY, 7 * WEEKS_AHEAD));
const start = addDays(fridays[0], -4); // that week's Monday
const end = addDays(fridays[fridays.length - 1], 2); // the last week's Sunday
console.log(`Friday hub, ${TODAY}: weeks of ${fridays[0]} to ${fridays[fridays.length - 1]}`);

// ── 1–2. Release lists ──
const releases = JSON.parse(readFileSync(RELEASES, "utf8")) as { asOf: string; films: ListRelease[] };
const listYear = Number(releases.asOf.slice(0, 4));
const LIST_SOURCE = (year: number): Source => ({ name: `Wikipedia: List of Telugu films of ${year}`, url: wikiUrl(`List of Telugu films of ${year}`), via: null });
const listed: (ListRelease & { date: string; listedBy: Source })[] = [];
for (const r of releases.films) {
  if (!r.date || r.date < start || r.date > end) continue;
  listed.push({ ...r, date: r.date, listedBy: r.source === "wikipedia-list" ? LIST_SOURCE(r.year) : r.source === "manual" ? { name: "Editor addition (releases/manual.csv)", url: null, via: null } : { name: "Tollywood Analysis film data", url: null, via: null } });
}
for (let y = listYear + 1; y <= Number(end.slice(0, 4)); y++) {
  const text = await raw(`List of Telugu films of ${y}`);
  if (!text) continue;
  const rows = parseYear(y, text).filter((r): r is ListRelease & { date: string } => !!r.date && r.date >= start && r.date <= end);
  console.log(`  ${y} list: ${rows.length} films in the window`);
  for (const r of rows) listed.push({ ...r, listedBy: LIST_SOURCE(y) });
}
if (releases.asOf < TODAY) console.log(`  note: releases.json is from ${releases.asOf}; run npm run releases:update first (npm run friday:update does).`);

// ── 4. Editor entries ──
const editor = existsSync(MANUAL) ? parseEditorCsv(readFileSync(MANUAL, "utf8")) : { byFilm: new Map(), added: [], problems: [] };
for (const a of editor.added) {
  if (listed.some((r) => titleKey(r.title, r.year) === titleKey(a.title, a.date.slice(0, 4)))) continue;
  if (a.date < start || a.date > end) continue;
  listed.push({ title: a.title, date: a.date, year: Number(a.date.slice(0, 4)), kind: a.kind, language: null, director: null, cast: [], wiki: null, source: "manual", listedBy: a.source });
}

// ── 3. Articles of released films ──
const prev: FridayData | null = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : null;
const prevFilms = new Map<string, FridayFilm>();
for (const w of prev?.weeks ?? []) for (const f of w.films) prevFilms.set(f.id, f);

const fetched: Fetched[] = [];
for (const r of listed) {
  const id = filmId(r.title, r.year);
  const f: Fetched = { id, title: r.title, date: r.date, kind: r.kind, language: r.language, director: r.director, cast: r.cast, wiki: r.wiki, listedBy: r.listedBy, budget: null, dayWise: [], ott: null };
  if (r.wiki && r.date <= TODAY) {
    const text = await raw(r.wiki);
    if (text) {
      f.budget = infoboxMoney(text, "budget", r.wiki);
      const points = boxOfficePoints(text, r.date, r.wiki);
      const box = infoboxGrossPoint(text, r.date, r.wiki, TODAY);
      // The infobox often repeats a figure the prose already gave, from the same report: keep one.
      if (box && !points.some((p) => p.grossCr === box.grossCr && p.source.url === box.source.url)) points.push(box);
      f.dayWise = points;
      f.ott = ottOf(text, r.date, r.wiki);
    }
  }
  fetched.push(f);
}

// ── Merge ──
const weeks = new Map<string, FridayFilm[]>();
// Older weeks keep what they had; only new editor entries still apply to them.
for (const w of prev?.weeks ?? []) if (w.friday < fridays[0]) weeks.set(w.friday, w.films.map((f) => mergeFilm(f, null, editor.byFilm.get(titleKey(f.title, f.date.slice(0, 4))) ?? [], TODAY)));
const seen = new Set<string>();
for (const f of fetched) {
  if (seen.has(f.id)) continue;
  seen.add(f.id);
  const merged = mergeFilm(prevFilms.get(f.id), f, editor.byFilm.get(titleKey(f.title, f.date.slice(0, 4))) ?? [], TODAY);
  const fri = fridayOf(merged.date);
  weeks.set(fri, [...(weeks.get(fri) ?? []), merged]);
}
// A film that dropped off every list (postponed, renamed) leaves the hub, unless it has sourced box office or editor data.
for (const [id, p] of prevFilms) {
  if (seen.has(id) || fridayOf(p.date) < fridays[0]) continue;
  if (!p.dayWise.length && !p.editor.length) {
    console.log(`  - ${p.title} (${p.date}) is no longer on any list: left out`);
    continue;
  }
  const merged = mergeFilm(p, null, editor.byFilm.get(titleKey(p.title, p.date.slice(0, 4))) ?? [], TODAY);
  const fri = fridayOf(merged.date);
  weeks.set(fri, [...(weeks.get(fri) ?? []), merged]);
}
for (const fri of fridays) if (!weeks.has(fri)) weeks.set(fri, []);

const order = (a: FridayFilm, b: FridayFilm) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title);
const outWeeks: FridayWeek[] = [...weeks.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([friday, films]) => ({ friday, films: films.sort(order) }));
const all = outWeeks.flatMap((w) => w.films);
const data: FridayData = {
  version: FRIDAY_VERSION,
  checkedAt: TODAY,
  updatedAt: all.reduce((m, f) => (f.updatedAt > m ? f.updatedAt : m), prev?.updatedAt ?? ""),
  sources: [
    "Wikipedia: List of Telugu films of each year (CC BY-SA 4.0)",
    "Wikipedia film articles (CC BY-SA 4.0): infobox budget and gross, Box office and Home media sections, with the trade reports they cite",
    "Editor entries (lib/data/friday/manual.csv), each with a source link",
  ],
  weeks: outWeeks,
};
const next = JSON.stringify(data, null, 1) + "\n";
const before = existsSync(OUT) ? readFileSync(OUT, "utf8") : "";
mkdirSync("lib/data/friday", { recursive: true });
if (next !== before) writeFileSync(OUT, next);

// ── Report ──
console.log(`\n${next === before ? "No change to" : "Saved"} ${OUT} (${requests} requests to Wikipedia).`);
for (const w of outWeeks.filter((x) => x.friday >= fridays[0])) {
  console.log(`  Friday ${w.friday}: ${w.films.length ? "" : "no films listed"}`);
  for (const f of w.films) {
    const last = f.dayWise[f.dayWise.length - 1];
    const bits = [f.budget ? `budget ₹${f.budget.lowCr === f.budget.highCr ? f.budget.lowCr : `${f.budget.lowCr}–${f.budget.highCr}`} cr` : "no budget", last ? `₹${last.grossCr} cr by ${last.date}` : f.date <= TODAY ? "no gross reported" : "upcoming", f.ott ? `OTT ${f.ott.platform}${f.ott.date ? ` ${f.ott.date}` : " (date not announced)"}` : null, f.verdict ? `verdict ${f.verdict.value}` : null, f.wiki ? null : "no article"].filter(Boolean);
    console.log(`    ${f.date} ${f.title}: ${bits.join(", ")}`);
  }
}
if (editor.problems.length) {
  console.log(`\n${editor.problems.length} editor rows need a look (left out, nothing guessed):`);
  for (const p of editor.problems) console.log(`  - ${p}`);
}
