import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/og/site";
import { getLedger } from "@/lib/ledger";
import { getHeroSummaries } from "@/lib/ledger-rows";
import { getDirectors } from "@/lib/directors";

const PAGES = ["", "/heroes", "/directors", "/compare", "/friday", "/calls", "/releases", "/films", "/methodology", "/annexure"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [heroes, ledger, directors] = await Promise.all([getHeroSummaries(), getLedger(), getDirectors()]);
  return [
    ...PAGES.map((p) => ({ url: `${SITE_URL}${p}`, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.8 })),
    ...heroes.map((h) => ({ url: `${SITE_URL}/hero/${h.slug}`, changeFrequency: "weekly" as const, priority: 0.7 })),
    ...directors.map((d) => ({ url: `${SITE_URL}/director/${d.slug}`, changeFrequency: "monthly" as const, priority: 0.5 })),
    ...ledger.films.map((f) => ({ url: `${SITE_URL}/film/${f.slug}`, changeFrequency: "monthly" as const, priority: 0.4 })),
  ];
}
