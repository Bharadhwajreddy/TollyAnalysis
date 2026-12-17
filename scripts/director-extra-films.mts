/**
 * Director-only films: Telugu films (2000 on) a director made without one of our tracked heroes in the lead,
 * so his page and stats show his whole Telugu career, not just his films with our heroes.
 *
 * Input: a CSV of candidates (director as the site names him, title, year, Wikipedia URL, Wikidata id) found from
 * Wikidata's director (P57) records, and a JSON of the films' English Wikipedia wikitext fetched beforehand.
 * Verdicts come from the film's own article with the same parser the main import uses; films already in
 * snapshot.json keep the snapshot's result (editor checks included). No result is guessed.
 *
 * Results checked by hand (lib/data/tolly/director-extra-verdicts.json, keyed by Wikidata id) replace the parsed
 * ones: a trade-report or Wikipedia result with its link, straight-to-streaming, or a film to leave out.
 *
 * Usage: npx tsx scripts/director-extra-films.mts <candidates.csv> <articles.json>
 */
import { readFileSync, writeFileSync } from "node:fs";
import { articleVerdict } from "@/lib/import/verdict";
import { parseCrore } from "@/lib/import/money";
import { firstLink, infoboxField, plainText, splitTop } from "@/lib/import/wikitext";
import { looksUnreleased } from "@/lib/import/classify";

const [csvPath, artPath] = process.argv.slice(2);
const OUT = "lib/data/tolly/director-extra-films.json";
const snapshot = JSON.parse(readFileSync("lib/data/real/snapshot.json", "utf8"));
const asOf: string = JSON.parse(readFileSync("lib/data/releases/releases.json", "utf8")).asOf;
const articles: Record<string, { title: string; text: string }> = JSON.parse(readFileSync(artPath, "utf8"));
interface SnapFilm { qid?: string; title: string; article: string; releaseDate: string | null; dateApproximate: boolean; languages: string[]; verdict: { verdict: string; sentence: string } | null; gross: { low: number; text: string } | null; starring: string[] }
const byQid = new Map<string, SnapFilm>((snapshot.films as SnapFilm[]).filter((f) => f.qid).map((f) => [f.qid!, f]));

const DIRECT_OTT = /direct(?:ly)?[- ]to[- ](?:OTT|streaming|digital|video)|released directly (?:on|via|through)|skipp(?:ed|ing) (?:a |its )?theatrical release|bypass(?:ed|ing) (?:a |its )?theatrical|instead of a theatrical release|world premiere on (?:\[\[)?(?:Netflix|Amazon|Prime|Aha|ZEE5|Zee5|Disney|Hotstar|Sony|ETV)/i;
const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
function filmDate(raw: string | null): string | null {
  if (!raw) return null;
  const fd = /\{\{\s*(?:Film date|Start date|FilmDate)\s*\|(?:[^|}]*=[^|}]*\|)*\s*(\d{4})\s*\|\s*(\d{1,2})\s*\|\s*(\d{1,2})/i.exec(raw);
  if (fd) return `${fd[1]}-${fd[2].padStart(2, "0")}-${fd[3].padStart(2, "0")}`;
  const t = plainText(raw);
  const a = /(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/.exec(t);
  if (a && MONTHS.includes(a[2].toLowerCase())) return `${a[3]}-${String(MONTHS.indexOf(a[2].toLowerCase()) + 1).padStart(2, "0")}-${a[1].padStart(2, "0")}`;
  const b = /([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})/.exec(t);
  if (b && MONTHS.includes(b[1].toLowerCase())) return `${b[3]}-${String(MONTHS.indexOf(b[1].toLowerCase()) + 1).padStart(2, "0")}-${b[2].padStart(2, "0")}`;
  return null;
}
function starring(raw: string | null): string[] {
  if (!raw) return [];
  const cleaned = raw.replace(/<!--[\s\S]*?-->/g, "").replace(/<ref[^>]*\/>/g, "").replace(/<ref[^>]*>[\s\S]*?<\/ref>/g, "").replace(/\{\{\s*(?:plain ?list|ubl|unbulleted list|flatlist|hlist)\s*\|/gi, "");
  const out: string[] = [];
  for (const part of cleaned.split(/\n\s*\*|<br\s*\/?>/i).flatMap((p) => splitTop(p, ",")).flatMap((p) => splitTop(p, "|"))) {
    const l = firstLink(part);
    const n = (l ? l.text || l.target : plainText(part)).replace(/[{}*]/g, "").replace(/\s*\(.*?\)\s*/g, "").trim();
    if (n.length > 1 && !/[=]/.test(n)) out.push(n);
  }
  return out;
}
function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true; else if (c === ",") { row.push(cell); cell = ""; } else if (c === "\n") { row.push(cell.replace(/\r$/, "")); rows.push(row); row = []; cell = ""; } else cell += c;
  }
  if (cell || row.length) rows.push([...row, cell]);
  const [h, ...rest] = rows;
  return rest.filter((r) => r.length === h.length).map((r) => Object.fromEntries(h.map((k, i) => [k.replace(/^﻿/, ""), r[i]])));
}

const DAY = 864e5;
interface Checked { title: string; result?: string | null; route?: string; drop?: boolean; gross?: number | null; url: string; notes: string }
const CHECKED: Record<string, Checked> = JSON.parse(readFileSync("lib/data/tolly/director-extra-verdicts.json", "utf8")).films;
/** Left out by hand: the same film is already on the site under another spelling, or this is another version of one. */
const DROP: Record<string, string> = {
  Q7499243: "Siva Manasulo Sruthi is on the site as Shiva Manasulo Shruti.",
  Q3523843: "Kuselan is the Tamil version of Kathanayakudu, which is counted.",
};
/** Sentences the parser misreads, checked by hand: the result is left blank rather than guessed. */
const MISREAD: Record<string, string> = {
  Q5533254: "Genius (2012): the sentence names the writer's earlier blockbusters, not this film's result.",
  Q121337995: "Ahimsa (2023): \"It cannot be said that … was a hit\" is a negation.",
};
const films: Record<string, unknown>[] = [];
const skipped: Record<string, number> = {};
const skip = (why: string) => (skipped[why] = (skipped[why] ?? 0) + 1);
for (const r of parseCsv(readFileSync(csvPath, "utf8"))) {
  if (DROP[r.wikidata]) { skip("same film as one already counted"); continue; }
  const checked = CHECKED[r.wikidata];
  if (checked?.drop) { skip("not a feature film"); continue; }
  const snap = byQid.get(r.wikidata);
  const artTitle = r.wikipedia ? decodeURIComponent(r.wikipedia.split("/wiki/")[1]).replace(/_/g, " ") : null;
  const art = artTitle ? articles[artTitle] : undefined;
  if (!art && !snap) { skip("no Wikipedia article"); continue; }
  const text = art?.text ?? "";
  const lang = snap ? snap.languages.join(", ") : (infoboxField(text, "language") ?? "");
  if (!/telugu/i.test(lang)) { skip("not a Telugu film"); continue; }
  const date: string | null = snap?.releaseDate ?? filmDate(infoboxField(text, "released"));
  const year = date ? Number(date.slice(0, 4)) : Number(r.year) || null;
  if (!year || year < 2000) { skip(year ? "before 2000" : "no release year"); continue; }
  if ((date ?? `${year}-12-31`) > asOf || (!date && looksUnreleased(plainText(infoboxField(text, "released") ?? "")))) { skip("not released yet"); continue; }
  const parsed = MISREAD[r.wikidata] ? null : snap ? snap.verdict : articleVerdict(text);
  const v = checked?.result ? { verdict: checked.result, sentence: checked.notes } : parsed;
  const ott = checked?.route === "ott" || (!v && DIRECT_OTT.test(text));
  const parsedGross = snap ? snap.gross : parseCrore(infoboxField(text, "gross"));
  const gross = checked?.gross != null ? { low: checked.gross, text: `₹${checked.gross} crore` } : parsedGross;
  const recent = !!date && (Date.parse(asOf) - Date.parse(date)) / DAY < 120;
  films.push({
    director: r.director,
    title: snap?.title ?? plainText(art!.title.replace(/\s*\((?:\d{4} )?(?:Telugu )?film\)$/, "")),
    date: snap ? (snap.dateApproximate ? null : snap.releaseDate) : date,
    year,
    verdict: recent || ott ? null : (v?.verdict ?? null),
    sentence: recent || ott ? null : (v?.sentence ?? null),
    route: ott ? "ott" : "theatrical",
    recent,
    gross: gross ? gross.low : null,
    grossText: gross?.text ?? null,
    starring: (snap?.starring ?? starring(infoboxField(text, "starring"))).slice(0, 3),
    verdictUrl: v ? (checked?.result ? checked.url : null) : null,
    wiki: `https://en.wikipedia.org/wiki/${encodeURIComponent((art?.title ?? snap!.article).replace(/ /g, "_"))}`,
    wikidata: r.wikidata,
  });
}
const k = (f: Record<string, unknown>) => `${f.director}|${f.date ?? f.year}`;
films.sort((a, b) => k(a).localeCompare(k(b)));
writeFileSync(OUT, JSON.stringify({ source: "Wikidata director records (P57) and each film's English Wikipedia article", asOf, films }, null, 1) + "\n");
console.log(`${films.length} films kept; ${films.filter((f) => f.verdict).length} with a verdict; skipped:`, skipped);
