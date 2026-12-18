/**
 * Search metadata and Schema.org JSON-LD.
 *
 * Two layers:
 * 1. Pure builders (no data access): absolute URLs, safe JSON-LD serialisation, `withSeo()` that adds a per-page
 *    canonical and a complete OpenGraph/Twitter block to a page's own metadata, and Schema.org node builders.
 * 2. Data-backed graphs (`getHeroSeo`, `getDirectorSeo`, `getFilmSeo`, `homeJsonLd`, …) that read the same data the
 *    pages render, so every number in structured data is the number on the page. Demo data never reaches them.
 *
 * Titles and descriptions stay the pages' own (docs/design/VOICE.md). This file only adds the plumbing around them.
 * Next.js merges `metadata` shallowly: a page that sets `openGraph` replaces the root block, so `withSeo` always
 * emits the full block (siteName, locale, type, url).
 */
import type { Metadata } from "next";
import { createElement } from "react";
import { HERO_PHOTOS, heroPhoto } from "@/lib/constants/photos";
import { YOUTUBE_URL } from "@/lib/constants/site";
import { heroFacts } from "@/lib/data/real/hero-facts";
import { socialHandles } from "@/lib/data/real/load";
import { directorPhoto } from "@/lib/director-photos";
import { getDirector, getDirectors } from "@/lib/directors";
import { DATA_MODE } from "@/lib/env";
import { tollyIndexEnabled } from "@/lib/features";
import { getLedger } from "@/lib/ledger";
import { getHeroSummaries } from "@/lib/ledger-rows";
import { SITE_NAME, SITE_URL } from "@/lib/og/site";
import { getPerson } from "@/lib/repositories";
import { tollyMeta } from "@/lib/tolly/view";

// ---------------------------------------------------------------------------------------------
// Site constants
// ---------------------------------------------------------------------------------------------

export { SITE_NAME, SITE_URL };
export const SITE_ALTERNATE_NAMES = ["Tolly Analysis", "TollyAnalysis", "tollyanalysis.com"];
export const SITE_TAGLINE = "Who is Tollywood’s biggest hero?";
export const SITE_TITLE = `${SITE_NAME} · ${SITE_TAGLINE}`;
export const SITE_DESCRIPTION = "Who is the real No. 1 hero of Tollywood? Every film since 2000, hits and flops, in one score. Made by fans, for fans.";
export const SITE_LOCALE = "en_IN";
export const SITE_LANGUAGE = "en-IN";
/** Page background in light mode (the manifest's colours). */
export const THEME_COLOR = "#fffdf9";
export const SITE_KEYWORDS = [
  "Tollywood Analysis",
  "Tolly Analysis",
  "tollyanalysis",
  "Tollywood",
  "Telugu cinema",
  "Telugu heroes ranking",
  "Tollywood hero ranking",
  "No 1 hero in Tollywood",
  "Telugu heroes hits and flops",
  "Telugu box office",
  "Tollywood box office collection",
  "Telugu directors hit rate",
  "Tolly Index",
];
/** The site's own channels, for the Organization's sameAs. */
export const SITE_SAME_AS = [YOUTUBE_URL, "https://github.com/Bharadhwajreddy/TollyAnalysis"];

export const ORGANIZATION_ID = `${SITE_URL}/#organization`;
export const WEBSITE_ID = `${SITE_URL}/#website`;
export const DATASET_ID = `${SITE_URL}/#dataset`;

// ---------------------------------------------------------------------------------------------
// URLs and safe serialisation
// ---------------------------------------------------------------------------------------------

/** Absolute URL for a site path. The home page is the bare origin, as in the sitemap. */
export function absoluteUrl(path = "/"): string {
  if (/^https?:\/\//i.test(path)) return path;
  const p = path.startsWith("/") ? path : `/${path}`;
  return p === "/" ? SITE_URL : `${SITE_URL}${p}`;
}

export const heroPath = (slug: string) => `/hero/${slug}`;
export const directorPath = (slug: string) => `/director/${slug}`;
export const filmPath = (slug: string) => `/film/${slug}`;
/** Stable `@id` of a hero's Person node, shared by every page that mentions him. */
export const personId = (slug: string) => `${absoluteUrl(heroPath(slug))}#person`;
/** Stable `@id` of a director's Person node. */
export const directorId = (slug: string) => `${absoluteUrl(directorPath(slug))}#person`;

export function wikipediaUrl(article: string | null | undefined): string | null {
  return article ? `https://en.wikipedia.org/wiki/${encodeURIComponent(article.replace(/ /g, "_"))}` : null;
}

export function wikidataUrl(id: string | null | undefined): string | null {
  return id && /^Q\d+$/.test(id) ? `https://www.wikidata.org/wiki/${id}` : null;
}

/** Creative Commons licence code (as stored in the photo credits) to its deed URL. */
export function licenseUrl(code: string | null | undefined): string | null {
  if (!code) return null;
  const c = code.trim().toUpperCase().replace(/\s+/g, "-");
  if (c === "CC0" || c === "CC0-1.0" || c === "PUBLIC-DOMAIN") return "https://creativecommons.org/publicdomain/zero/1.0/";
  const m = /^CC-(BY(?:-SA)?)-(\d\.\d)$/.exec(c);
  return m ? `https://creativecommons.org/licenses/${m[1].toLowerCase()}/${m[2]}/` : null;
}

/**
 * JSON for a `<script type="application/ld+json">` body. `<`, `>` and `&` become unicode escapes so a value can never
 * close the script element; U+2028/U+2029 are escaped for old parsers. The output still parses back to the same value.
 */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

export type JsonLdNode = Record<string, unknown>;
export interface JsonLdGraph {
  "@context": "https://schema.org";
  "@graph": JsonLdNode[];
}

/** One `@graph` document from several nodes; falsy entries are dropped. */
export function jsonLdGraph(...nodes: (JsonLdNode | null | undefined | false)[]): JsonLdGraph {
  return { "@context": "https://schema.org", "@graph": nodes.filter((n): n is JsonLdNode => !!n) };
}

/** Server-rendered structured-data block. Not executable, so a plain `<script>` (not next/script). */
export function JsonLd({ data }: { data: JsonLdGraph | JsonLdNode }) {
  return createElement("script", { type: "application/ld+json", dangerouslySetInnerHTML: { __html: serializeJsonLd(data) } });
}

// ---------------------------------------------------------------------------------------------
// Page metadata
// ---------------------------------------------------------------------------------------------

/** The plain text a title resolves to (the root template adds " · Tollywood Analysis"). */
function titleText(t: Metadata["title"]): string {
  if (!t) return SITE_TITLE;
  if (typeof t === "string") return `${t} · ${SITE_NAME}`;
  if ("absolute" in t && t.absolute) return t.absolute;
  if ("default" in t && t.default) return t.default;
  return SITE_TITLE;
}

/**
 * A page's own metadata plus its canonical and a full OpenGraph/Twitter block. Whatever the page already set (a share
 * card image, its own social title) wins over the defaults here; only the URL and canonical are forced.
 */
export function withSeo(meta: Metadata, path: string, opts: { type?: "website" | "profile" | "article"; keywords?: string[] } = {}): Metadata {
  const title = titleText(meta.title);
  const description = typeof meta.description === "string" ? meta.description : SITE_DESCRIPTION;
  const og = (meta.openGraph ?? {}) as Record<string, unknown>;
  const tw = (meta.twitter ?? {}) as Record<string, unknown>;
  return {
    ...meta,
    ...(opts.keywords?.length ? { keywords: opts.keywords } : {}),
    alternates: { ...meta.alternates, canonical: path },
    openGraph: {
      title,
      description,
      siteName: SITE_NAME,
      locale: SITE_LOCALE,
      type: "website",
      ...og,
      ...(opts.type ? { type: opts.type } : {}),
      url: absoluteUrl(path),
    } as Metadata["openGraph"],
    twitter: { card: "summary", title, description, ...tw } as Metadata["twitter"],
  };
}

/** Full metadata for a page with no metadata of its own yet. */
export function pageMetadata(input: { title: string | { absolute: string }; description: string; path: string; keywords?: string[] }): Metadata {
  return withSeo({ title: input.title, description: input.description }, input.path, { keywords: input.keywords });
}

/** For "not found" pages: never indexed. */
export const NOT_INDEXED: Metadata["robots"] = { index: false, follow: false };

// ---------------------------------------------------------------------------------------------
// Schema.org node builders (pure)
// ---------------------------------------------------------------------------------------------

export function organizationJsonLd(): JsonLdNode {
  return {
    "@type": "Organization",
    "@id": ORGANIZATION_ID,
    name: SITE_NAME,
    alternateName: SITE_ALTERNATE_NAMES,
    url: SITE_URL,
    logo: { "@type": "ImageObject", url: absoluteUrl("/icon.svg"), contentUrl: absoluteUrl("/icon.svg") },
    description: SITE_DESCRIPTION,
    sameAs: SITE_SAME_AS,
    knowsAbout: ["Telugu cinema", "Tollywood box office", "Telugu film heroes", "Telugu film directors"],
  };
}

export function websiteJsonLd(): JsonLdNode {
  return {
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    url: SITE_URL,
    name: SITE_NAME,
    alternateName: SITE_ALTERNATE_NAMES,
    description: SITE_DESCRIPTION,
    inLanguage: SITE_LANGUAGE,
    publisher: { "@id": ORGANIZATION_ID },
  };
}

export interface Crumb {
  name: string;
  path: string;
}

export function breadcrumbJsonLd(crumbs: Crumb[], pagePath?: string): JsonLdNode {
  return {
    "@type": "BreadcrumbList",
    ...(pagePath ? { "@id": `${absoluteUrl(pagePath)}#breadcrumb` } : {}),
    itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: absoluteUrl(c.path) })),
  };
}

export interface ListEntry {
  name: string;
  /** Site path or absolute URL of the entry's own page. */
  path: string;
  image?: string | null;
  /** Schema.org `@id` of the entity the entry stands for (e.g. a hero's Person node). */
  id?: string;
  description?: string;
}

/** Ranked list (best first) whose entries link to their pages and, when given, to their entity `@id`. */
export function itemListJsonLd(input: { name: string; path: string; description?: string; itemType?: string; entries: ListEntry[]; ordered?: boolean }): JsonLdNode {
  const itemType = input.itemType ?? "Person";
  return {
    "@type": "ItemList",
    "@id": `${absoluteUrl(input.path)}#list`,
    name: input.name,
    ...(input.description ? { description: input.description } : {}),
    url: absoluteUrl(input.path),
    numberOfItems: input.entries.length,
    itemListOrder: input.ordered === false ? "https://schema.org/ItemListUnordered" : "https://schema.org/ItemListOrderDescending",
    itemListElement: input.entries.map((e, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: e.name,
      url: absoluteUrl(e.path),
      item: {
        "@type": itemType,
        ...(e.id ? { "@id": e.id } : {}),
        name: e.name,
        url: absoluteUrl(e.path),
        ...(e.image ? { image: absoluteUrl(e.image) } : {}),
        ...(e.description ? { description: e.description } : {}),
      },
    })),
  };
}

/** A page node tying the page to the site, its breadcrumb and the entity it is about. */
export function webPageJsonLd(input: { path: string; name: string; description: string; type?: string; aboutId?: string; dateModified?: string; breadcrumb?: boolean }): JsonLdNode {
  const url = absoluteUrl(input.path);
  return {
    "@type": input.type ?? "WebPage",
    "@id": `${url}#webpage`,
    url,
    name: input.name,
    description: input.description,
    inLanguage: SITE_LANGUAGE,
    isPartOf: { "@id": WEBSITE_ID },
    publisher: { "@id": ORGANIZATION_ID },
    ...(input.aboutId ? { about: { "@id": input.aboutId }, mainEntity: { "@id": input.aboutId } } : {}),
    ...(input.breadcrumb ? { breadcrumb: { "@id": `${url}#breadcrumb` } } : {}),
    ...(input.dateModified ? { dateModified: input.dateModified } : {}),
  };
}

export interface DatasetInput {
  asOf: string;
  version: string;
  firstYear: number;
  heroesRanked: number;
  heroesTotal: number;
  filmsTotal: number;
}

export function datasetJsonLd(d: DatasetInput): JsonLdNode {
  return {
    "@type": "Dataset",
    "@id": DATASET_ID,
    name: "Tollywood Analysis, Telugu heroes and their films",
    description: `${d.heroesTotal} Telugu heroes and ${d.filmsTotal.toLocaleString("en-IN")} lead films since ${d.firstYear}. Hits, flops, reported grosses and the Tolly Index, with ${d.heroesRanked} heroes ranked.`,
    url: SITE_URL,
    identifier: d.version,
    version: d.version,
    keywords: ["Telugu cinema", "Tollywood", "box office", "film verdicts", "hit rate", "film actors", "India"],
    creator: { "@id": ORGANIZATION_ID },
    publisher: { "@id": ORGANIZATION_ID },
    inLanguage: SITE_LANGUAGE,
    isAccessibleForFree: true,
    license: absoluteUrl("/terms"),
    dateModified: d.asOf,
    temporalCoverage: `${d.firstYear}-01-01/${d.asOf}`,
    spatialCoverage: { "@type": "Place", name: "India" },
    measurementTechnique: absoluteUrl("/methodology"),
    isBasedOn: ["https://en.wikipedia.org/", "https://www.wikidata.org/", "https://commons.wikimedia.org/"],
  };
}

/**
 * Entity links for a hero: Wikipedia, Wikidata, his official X and Instagram, and his website. IMDb is left out on
 * purpose (IMDb is named only on /annexure/sources).
 */
export function heroSameAs(input: { wikiArticle?: string | null; wikidataId?: string | null; instagram?: string | null; x?: string | null; website?: string | null }): string[] {
  const urls = [
    wikipediaUrl(input.wikiArticle),
    wikidataUrl(input.wikidataId),
    input.instagram ? `https://www.instagram.com/${input.instagram}/` : null,
    input.x ? `https://x.com/${input.x}` : null,
    input.website && /^https?:\/\//.test(input.website) ? input.website : null,
  ];
  return [...new Set(urls.filter((u): u is string => !!u))];
}

// ---------------------------------------------------------------------------------------------
// Data-backed graphs (real data only)
// ---------------------------------------------------------------------------------------------

const real = () => DATA_MODE === "real";
const live = () => real() && tollyIndexEnabled();

/** Ranked heroes as list entries, best first. */
export async function rankedHeroEntries(limit?: number): Promise<ListEntry[]> {
  if (!live()) return [];
  const ranked = (await getHeroSummaries()).filter((h) => h.rank !== null && h.index !== null).sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0));
  return (limit ? ranked.slice(0, limit) : ranked).map((h) => ({
    name: h.name,
    path: heroPath(h.slug),
    id: personId(h.slug),
    image: h.img,
    description: `Tolly Index No. ${h.rank}, ${(h.index as number).toFixed(1)}`,
  }));
}

/** Home: the site, the dataset and the top ten. */
export async function homeJsonLd(): Promise<JsonLdGraph> {
  if (!live()) return jsonLdGraph(organizationJsonLd(), websiteJsonLd());
  const [heroes, ledger, top] = await Promise.all([getHeroSummaries(), getLedger(), rankedHeroEntries(10)]);
  return jsonLdGraph(
    organizationJsonLd(),
    websiteJsonLd(),
    webPageJsonLd({ path: "/", name: SITE_TITLE, description: SITE_DESCRIPTION, aboutId: DATASET_ID, dateModified: tollyMeta.asOf }),
    datasetJsonLd({
      asOf: tollyMeta.asOf,
      version: tollyMeta.version,
      firstYear: 2000,
      heroesRanked: heroes.filter((h) => h.rank !== null).length,
      heroesTotal: heroes.length,
      filmsTotal: ledger.films.length,
    }),
    itemListJsonLd({ name: "Tolly Index top ten", path: "/", entries: top }),
  );
}

/** A listing page: the page, its breadcrumb and (when given) the list it shows. */
export function listingJsonLd(input: { path: string; name: string; description: string; crumbs?: Crumb[]; type?: string; list?: JsonLdNode | null }): JsonLdGraph {
  const crumbs = input.crumbs ?? [
    { name: "Home", path: "/" },
    { name: input.name, path: input.path },
  ];
  return jsonLdGraph(
    webPageJsonLd({ path: input.path, name: `${input.name} · ${SITE_NAME}`, description: input.description, type: input.type ?? "CollectionPage", breadcrumb: true, dateModified: real() ? tollyMeta.asOf : undefined }),
    breadcrumbJsonLd(crumbs, input.path),
    input.list ?? null,
  );
}

/** /hero/[slug]: ProfilePage, Person (with entity links), breadcrumb and his biggest films. */
export async function getHeroSeo(slug: string, description: string): Promise<JsonLdGraph | null> {
  const person = await getPerson(slug);
  if (!person) return null;
  const name = person.displayName;
  const path = heroPath(slug);
  const id = personId(slug);
  const photo = heroPhoto(slug);
  const credit = HERO_PHOTOS[slug];
  const lic = licenseUrl(credit?.license);
  const facts = real() ? heroFacts(slug) : null;
  const handles = real() ? socialHandles(slug) : null;
  const sameAs = heroSameAs({ wikiArticle: person.wikiArticle, wikidataId: person.wikidataId, instagram: handles?.instagram?.username, x: handles?.x?.username, website: facts?.website });
  const films = real() ? ((await getLedger()).byHero.get(slug) ?? []) : [];
  const top = films.filter((f) => f.gross !== null).sort((a, b) => (b.gross ?? 0) - (a.gross ?? 0)).slice(0, 10);

  const personNode: JsonLdNode = {
    "@type": "Person",
    "@id": id,
    name,
    url: absoluteUrl(path),
    mainEntityOfPage: { "@id": `${absoluteUrl(path)}#webpage` },
    jobTitle: "Film actor",
    knowsAbout: ["Telugu cinema", "Tollywood"],
    nationality: { "@type": "Country", name: "India" },
    ...(photo
      ? {
          image: {
            "@type": "ImageObject",
            url: absoluteUrl(photo),
            contentUrl: absoluteUrl(photo),
            ...(credit ? { creditText: credit.author, creator: { "@type": "Person", name: credit.author }, acquireLicensePage: credit.page } : {}),
            ...(lic ? { license: lic } : {}),
          },
        }
      : {}),
    ...(facts?.birthDate ? { birthDate: facts.birthDate } : {}),
    ...(facts?.birthPlace ? { birthPlace: { "@type": "Place", name: facts.birthPlace } } : {}),
    ...(facts?.deathDate ? { deathDate: facts.deathDate } : {}),
    ...(sameAs.length ? { sameAs } : {}),
  };

  return jsonLdGraph(
    webPageJsonLd({ path, name: `${name} · ${SITE_NAME}`, description, type: "ProfilePage", aboutId: id, dateModified: real() ? tollyMeta.asOf : undefined, breadcrumb: true }),
    personNode,
    breadcrumbJsonLd(
      [
        { name: "Home", path: "/" },
        { name: "Heroes", path: "/heroes" },
        { name, path },
      ],
      path,
    ),
    top.length
      ? {
          "@type": "ItemList",
          "@id": `${absoluteUrl(path)}#top-films`,
          name: `${name}, biggest films`,
          numberOfItems: top.length,
          itemListOrder: "https://schema.org/ItemListOrderDescending",
          itemListElement: top.map((f, i) => ({
            "@type": "ListItem",
            position: i + 1,
            item: { "@type": "Movie", "@id": `${absoluteUrl(filmPath(f.slug))}#movie`, name: f.title, url: absoluteUrl(filmPath(f.slug)), ...(f.date ? { datePublished: f.date } : {}), actor: { "@id": id } },
          })),
        }
      : null,
  );
}

/** /director/[slug]: ProfilePage, Person (Film Director), breadcrumb and his films. */
export async function getDirectorSeo(slug: string, description: string): Promise<JsonLdGraph | null> {
  const d = await getDirector(slug);
  if (!d) return null;
  const path = directorPath(slug);
  const id = directorId(slug);
  const img = directorPhoto(slug);
  const films = [...d.films].sort((a, b) => (b.date ?? `${b.year}`).localeCompare(a.date ?? `${a.year}`));
  return jsonLdGraph(
    webPageJsonLd({ path, name: `${d.name} · ${SITE_NAME}`, description, type: "ProfilePage", aboutId: id, dateModified: real() ? tollyMeta.asOf : undefined, breadcrumb: true }),
    {
      "@type": "Person",
      "@id": id,
      name: d.name,
      url: absoluteUrl(path),
      mainEntityOfPage: { "@id": `${absoluteUrl(path)}#webpage` },
      jobTitle: "Film Director",
      knowsAbout: ["Telugu cinema", "Tollywood"],
      ...(img ? { image: absoluteUrl(img) } : {}),
    },
    breadcrumbJsonLd(
      [
        { name: "Home", path: "/" },
        { name: "Directors", path: "/directors" },
        { name: d.name, path },
      ],
      path,
    ),
    films.length
      ? {
          "@type": "ItemList",
          "@id": `${absoluteUrl(path)}#films`,
          name: `${d.name}, films as director`,
          numberOfItems: films.length,
          itemListOrder: "https://schema.org/ItemListUnordered",
          itemListElement: films.map((f, i) => ({
            "@type": "ListItem",
            position: i + 1,
            item: { "@type": "Movie", name: f.title, ...(f.date ? { datePublished: f.date } : { dateCreated: String(f.year) }), director: { "@id": id }, ...(f.wiki ? { sameAs: f.wiki } : {}) },
          })),
        }
      : null,
  );
}

/** /film/[slug]: the Movie, its heroes and director, and a breadcrumb. */
export async function getFilmSeo(slug: string, description: string): Promise<JsonLdGraph | null> {
  const f = (await getLedger()).bySlug.get(slug);
  if (!f) return null;
  const path = filmPath(slug);
  const id = `${absoluteUrl(path)}#movie`;
  return jsonLdGraph(
    webPageJsonLd({ path, name: `${f.title} (${f.year}) · ${SITE_NAME}`, description, aboutId: id, breadcrumb: true }),
    {
      "@type": "Movie",
      "@id": id,
      name: f.title,
      url: absoluteUrl(path),
      ...(f.date ? { datePublished: f.date } : { dateCreated: String(f.year) }),
      inLanguage: f.language,
      ...(f.heroes.length ? { actor: f.heroes.map((h) => ({ "@type": "Person", "@id": personId(h.slug), name: h.name, url: absoluteUrl(heroPath(h.slug)) })) } : {}),
      ...(f.director ? { director: { "@type": "Person", name: f.director.name, ...(f.director.slug ? { "@id": directorId(f.director.slug), url: absoluteUrl(directorPath(f.director.slug)) } : {}) } } : {}),
    },
    breadcrumbJsonLd(
      [
        { name: "Home", path: "/" },
        { name: "Films", path: "/films" },
        { name: `${f.title} (${f.year})`, path },
      ],
      path,
    ),
  );
}

/** /directors: the ranked directors, best first. */
export async function directorsJsonLd(description: string, limit = 25): Promise<JsonLdGraph> {
  const ranked = (await getDirectors()).filter((d) => d.ranked && d.rank !== null).sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0)).slice(0, limit);
  return listingJsonLd({
    path: "/directors",
    name: "Directors",
    description,
    list: ranked.length
      ? itemListJsonLd({
          name: "Telugu directors ranked",
          path: "/directors",
          entries: ranked.map((d) => ({ name: d.name, path: directorPath(d.slug), id: directorId(d.slug), image: directorPhoto(d.slug), description: d.index !== null ? `Director Index ${d.index.toFixed(1)}` : undefined })),
        })
      : null,
  });
}

/** /heroes: the full ranking, best first. */
export async function heroesJsonLd(description: string): Promise<JsonLdGraph> {
  const entries = await rankedHeroEntries();
  return listingJsonLd({
    path: "/heroes",
    name: "Heroes",
    description,
    list: entries.length ? itemListJsonLd({ name: "Tolly Index leaderboard", path: "/heroes", entries }) : null,
  });
}
