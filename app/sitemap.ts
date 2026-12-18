import type { MetadataRoute } from "next";
import { getDirectors } from "@/lib/directors";
import { getLedger } from "@/lib/ledger";
import { getHeroSummaries } from "@/lib/ledger-rows";
import { SITE_URL } from "@/lib/og/site";
import { tollyMeta } from "@/lib/tolly/view";

export const BASE_URL = SITE_URL;

/** Every indexable page that is not a hero, director or film profile. Old URLs (/rankings, /star-score, /trends, /tolly-index) redirect and stay out. */
export const STATIC_ROUTES = [
  "/",
  "/heroes",
  "/directors",
  "/compare",
  "/friday",
  "/calls",
  "/releases",
  "/films",
  "/methodology",
  "/annexure",
  "/annexure/heroes",
  "/annexure/registry",
  "/annexure/sources",
  "/annexure/coverage",
  "/annexure/changelog",
  "/annexure/corrections",
  "/annexure/photo-credits",
  "/careers",
  "/contact",
  "/terms",
  "/privacy",
] as const;

/** The pages people search for: the rankings, this Friday and the method. */
const PILLAR_ROUTES = new Set<string>(["/heroes", "/directors", "/friday", "/releases", "/films", "/compare", "/calls", "/methodology"]);
const LOW_PRIORITY_ROUTES = new Set<string>(["/terms", "/privacy", "/careers", "/contact"]);
/** Pages that change every week. */
const WEEKLY_ROUTES = new Set<string>(["/", "/heroes", "/friday", "/calls", "/releases"]);

const url = (path: string) => (path === "/" ? BASE_URL : `${BASE_URL}${path}`);

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [heroes, ledger, directors] = await Promise.all([getHeroSummaries(), getLedger(), getDirectors()]);
  const lastModified = tollyMeta.asOf ? new Date(`${tollyMeta.asOf}T06:00:00Z`) : new Date();
  const entries = new Map<string, MetadataRoute.Sitemap[number]>();
  const add = (path: string, priority: number, changeFrequency: "weekly" | "monthly") => {
    const u = url(path);
    if (!entries.has(u)) entries.set(u, { url: u, lastModified, changeFrequency, priority });
  };

  for (const route of STATIC_ROUTES) {
    const priority = route === "/" ? 1 : PILLAR_ROUTES.has(route) ? 0.9 : route.startsWith("/annexure") || LOW_PRIORITY_ROUTES.has(route) ? 0.45 : 0.75;
    add(route, priority, WEEKLY_ROUTES.has(route) ? "weekly" : "monthly");
  }
  for (const h of heroes) add(`/hero/${h.slug}`, 0.85, "weekly");
  for (const d of directors) add(`/director/${d.slug}`, 0.75, "monthly");
  for (const f of ledger.films) add(`/film/${f.slug}`, 0.6, "monthly");
  for (const h of heroes) if (h.films > 0) add(`/annexure/heroes/${h.slug}`, 0.4, "monthly");
  return [...entries.values()];
}
