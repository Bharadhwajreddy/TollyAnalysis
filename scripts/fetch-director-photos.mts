/**
 * Finds free-licensed director portraits on Wikimedia Commons (the lead image of the director's English Wikipedia
 * article), saves a small copy to public/directors/<slug>.jpg and records author + licence in
 * lib/data/director-photos.json (credited on /annexure/photo-credits).
 *
 * Only files hosted on Commons under CC BY, CC BY-SA, CC0, public domain or GODL-India are used; a fair-use image
 * on en.wikipedia, or an article that is not about a film-maker, is skipped. Directors with a photo already are
 * left alone. Who is looked up: every ranked director, the pairings grid, and anyone with recent or many films.
 * Usage: npm run photos:directors [-- --dry]
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { getDirectors } from "@/lib/directors";
import { getPairings } from "@/lib/pairings";

const UA = "TollywoodAnalysis/0.1 (director photo credits; https://github.com/Bharadhwajreddy/TollyAnalysis)";
const OUT = "lib/data/director-photos.json";
const dry = process.argv.includes("--dry");
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const FREE = /^(CC BY(-SA)? [\d.]+( [A-Za-z]+)?|CC0|Public domain|PD|GODL-India)$/i;
const FILM_WORDS = /director|film ?maker|screenwriter|filmmaker|cinematographer|actor|writer/i;

interface Credit {
  name: string;
  file: string;
  source: string;
  author: string;
  license: string;
  page: string;
}

async function get(url: string, tries = 7): Promise<Response> {
  for (let i = 0; ; i++) {
    const res = await fetch(url, { headers: { "user-agent": UA, "api-user-agent": UA } });
    if (res.status !== 429 || i >= tries) return res;
    await sleep(8000 * (i + 1));
  }
}

const strip = (s: string) =>
  s
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();

/** The article's lead image on Commons, if the article is about a film-maker. */
async function leadImage(name: string): Promise<string | null> {
  for (const title of [`${name} (director)`, `${name} (film director)`, name]) {
    const res = await get(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, "_"))}`);
    await sleep(1500);
    if (!res.ok) continue;
    const s = (await res.json()) as { type: string; description?: string; extract?: string; originalimage?: { source: string } };
    if (s.type === "disambiguation") continue;
    if (!FILM_WORDS.test(`${s.description ?? ""} ${s.extract?.slice(0, 300) ?? ""}`)) continue;
    const src = s.originalimage?.source;
    if (!src) return null;
    if (!src.includes("/wikipedia/commons/")) return null;
    return decodeURIComponent(src.split("/").pop()!.split("?")[0]);
  }
  return null;
}

async function main() {
  const credits: Record<string, Credit> = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : {};
  const [all, pairs] = await Promise.all([getDirectors(), getPairings(14)]);
  const grid = new Set(pairs.directors.map((d) => d.slug));
  const want = all.filter((d) => d.ranked || grid.has(d.slug) || (d.films.length >= 2 && d.lastYear >= 2022) || d.films.length >= 5);
  const none: string[] = [];
  for (const d of want) {
    if (credits[d.slug] && existsSync(`public${credits[d.slug].file}`)) continue;
    const file = await leadImage(d.name);
    if (!file) {
      none.push(d.name);
      console.log(`· ${d.name}: no free portrait`);
      continue;
    }
    const info = await get(`https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=extmetadata|url&iiurlwidth=330&titles=File:${encodeURIComponent(file)}`);
    await sleep(1500);
    if (!info.ok) {
      none.push(d.name);
      console.log(`· ${d.name}: Commons said ${info.status}`);
      continue;
    }
    const j = (await info.json()) as { query: { pages: Record<string, { imageinfo?: { thumburl: string; descriptionurl: string; extmetadata: Record<string, { value: string }> }[] }> } };
    const ii = Object.values(j.query.pages)[0]?.imageinfo?.[0];
    const lic = strip(ii?.extmetadata.LicenseShortName?.value ?? "");
    if (!ii || !FREE.test(lic)) {
      none.push(d.name);
      console.log(`· ${d.name}: ${file} is ${lic || "unlicensed"}, skipped`);
      continue;
    }
    const author = strip(ii.extmetadata.Artist?.value ?? "Unknown").slice(0, 120) || "Unknown";
    if (!dry) {
      const img = await get(ii.thumburl);
      await sleep(1500);
      if (!img.ok) {
        none.push(d.name);
        continue;
      }
      writeFileSync(`public/directors/${d.slug}.jpg`, Buffer.from(await img.arrayBuffer()));
    }
    credits[d.slug] = { name: d.name, file: `/directors/${d.slug}.jpg`, source: file.replace(/ /g, "_"), author, license: lic, page: ii.descriptionurl };
    console.log(`✓ ${d.name} ← ${file} (${lic}, ${author})`);
    if (!dry) writeFileSync(OUT, JSON.stringify(Object.fromEntries(Object.entries(credits).sort(([a], [b]) => a.localeCompare(b))), null, 2) + "\n");
  }
  console.log(`\n${Object.keys(credits).length} director photos. Still none for ${none.length}: ${none.join(", ")}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
