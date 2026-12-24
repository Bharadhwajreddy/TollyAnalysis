import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";

// Mock next/font and CSS imports so app/layout.tsx can be imported in the Node test environment
vi.mock("next/font/google", () => {
  const face = () => ({ variable: "--font-test", className: "font-test" });
  return { Playfair_Display: face, Teko: face, Hind: face, Hind_Guntur: face, Khand: face, Mukta: face, Ramabhadra: face, Rozha_One: face };
});
vi.mock("next/font/local", () => ({ default: () => ({ variable: "--font-local", className: "font-local" }) }));

vi.mock("@/app/globals.css", () => ({}));

import nextConfig, { securityHeaders } from "@/next.config";
import openNextConfig from "@/open-next.config";
import { metadata } from "@/app/layout";
import manifest from "@/app/manifest";
import { metadata as homeMetadata } from "@/app/page";
import robots from "@/app/robots";
import sitemap, { BASE_URL, STATIC_ROUTES } from "@/app/sitemap";
import {
  generateMetadata as generateHeroMetadata,
  generateStaticParams as generateHeroStaticParams,
} from "@/app/hero/[slug]/page";
import {
  generateMetadata as generateAnnexureHeroMetadata,
  generateStaticParams as generateAnnexureHeroStaticParams,
} from "@/app/annexure/heroes/[slug]/page";
import {
  generateMetadata as generateDirectorMetadata,
  generateStaticParams as generateDirectorStaticParams,
} from "@/app/director/[slug]/page";
import { generateMetadata as generateFilmMetadata, generateStaticParams as generateFilmStaticParams } from "@/app/film/[slug]/page";
import { generateMetadata as generateCompareMetadata } from "@/app/compare/page";
import { compareMetadata } from "@/app/compare/compare-view";
import { metadata as heroesMetadata } from "@/app/heroes/page";
import { metadata as directorsMetadata } from "@/app/directors/page";
import { metadata as releasesMetadata } from "@/app/releases/page";
import { metadata as fridayMetadata } from "@/app/friday/page";
import { metadata as callsMetadata } from "@/app/calls/page";
import { metadata as filmsMetadata } from "@/app/films/page";
import { metadata as methodologyMetadata } from "@/app/methodology/page";
import { metadata as annexureMetadata } from "@/app/annexure/page";
import { metadata as careersMetadata } from "@/app/careers/page";
import { metadata as contactMetadata } from "@/app/contact/page";
import { metadata as privacyMetadata } from "@/app/privacy/page";
import { metadata as termsMetadata } from "@/app/terms/page";
import { metadata as annexureSourcesMetadata } from "@/app/annexure/sources/page";
import { metadata as annexureRegistryMetadata } from "@/app/annexure/registry/page";
import { metadata as annexureCoverageMetadata } from "@/app/annexure/coverage/page";
import { metadata as annexureChangelogMetadata } from "@/app/annexure/changelog/page";
import { metadata as annexureCorrectionsMetadata } from "@/app/annexure/corrections/page";
import { metadata as annexurePhotoCreditsMetadata } from "@/app/annexure/photo-credits/page";
import { metadata as annexureHeroesMetadata } from "@/app/annexure/heroes/page";
import { clientIp } from "@/lib/security/rate-limit";
import {
  absoluteUrl,
  breadcrumbJsonLd,
  datasetJsonLd,
  directorsJsonLd,
  getDirectorSeo,
  getFilmSeo,
  getHeroSeo,
  heroesJsonLd,
  heroSameAs,
  homeJsonLd,
  itemListJsonLd,
  jsonLdGraph,
  licenseUrl,
  listingJsonLd,
  organizationJsonLd,
  pageMetadata,
  rankedHeroEntries,
  serializeJsonLd,
  SITE_NAME,
  SITE_URL,
  websiteJsonLd,
  withSeo,
  type JsonLdNode,
} from "@/lib/seo";
import { stripNames, voiceProblems } from "../voice-rules";

function parseJsonc(raw: string): Record<string, unknown> {
  // Strip single-line and block comments outside string literals if any exist
  const stripped = raw.replace(
    /\\"|"(?:\\"|[^"])*"|(\/\/.*|\/\*[\s\S]*?\*\/)/g,
    (match, comment) => (comment ? "" : match)
  );
  return JSON.parse(stripped) as Record<string, unknown>;
}

describe("Cloudflare Workers & OpenNext packaging (FR-001)", () => {
  it("wrangler.jsonc parses cleanly and declares OpenNext entrypoint, assets, compatibility flags, and custom domains", () => {
    const wranglerPath = resolve(process.cwd(), "wrangler.jsonc");
    const raw = readFileSync(wranglerPath, "utf8");
    const config = parseJsonc(raw) as {
      $schema?: string;
      name?: string;
      main?: string;
      compatibility_date?: string;
      compatibility_flags?: string[];
      assets?: { directory?: string; binding?: string };
      observability?: { enabled?: boolean };
      vars?: Record<string, string>;
      routes?: Array<{ pattern: string; custom_domain?: boolean }>;
    };

    expect(config.$schema).toBe("node_modules/wrangler/config-schema.json");
    expect(config.name).toBe("tolly-analysis");
    expect(config.main).toBe("./worker.ts");
    expect(config.compatibility_date).toBe("2025-05-05");
    expect(config.compatibility_flags).toEqual(
      expect.arrayContaining(["nodejs_compat", "global_fetch_strictly_public"])
    );
    expect(config.assets).toEqual({
      directory: ".open-next/assets",
      binding: "ASSETS",
    });
    expect(config.observability?.enabled).toBe(true);
    expect(config.vars?.NEXT_PUBLIC_DATA_MODE).toBe("real");
    expect(config.vars?.NEXT_PUBLIC_FEATURE_USER_RANKING).toBe("false");
    expect(config.routes).toEqual([
      { pattern: "tollyanalysis.com", custom_domain: true },
      { pattern: "www.tollyanalysis.com", custom_domain: true },
    ]);
  });

  it("open-next.config.ts exports a valid OpenNext Cloudflare configuration with enableCacheInterception enabled", () => {
    expect(openNextConfig).toBeDefined();
    expect(typeof openNextConfig).toBe("object");
    expect(openNextConfig.dangerous?.enableCacheInterception).toBe(true);
  });
});

describe("Public search-engine indexing & canonical metadata (FR-002)", () => {
  it("nextConfig.headers() returns security headers and does not block indexing with X-Robots-Tag", async () => {
    expect(securityHeaders.some((h) => h.key.toLowerCase() === "x-robots-tag")).toBe(false);
    expect(nextConfig.headers).toBeDefined();

    const headerRules = await nextConfig.headers!();
    expect(headerRules.length).toBeGreaterThan(0);

    const allHeaders = headerRules.flatMap((rule) => rule.headers);
    const frameOptions = allHeaders.find((h) => h.key === "X-Frame-Options");
    const contentTypeOptions = allHeaders.find((h) => h.key === "X-Content-Type-Options");
    const robotsHeader = allHeaders.find((h) => h.key.toLowerCase() === "x-robots-tag");

    expect(frameOptions?.value).toBe("DENY");
    expect(contentTypeOptions?.value).toBe("nosniff");
    expect(robotsHeader).toBeUndefined();
  });

  it("app/layout.tsx metadata sets metadataBase to https://tollyanalysis.com, enables indexing, and avoids root canonical trap", () => {
    expect(metadata.metadataBase?.toString()).toBe("https://tollyanalysis.com/");
    expect(metadata.robots).toMatchObject({ index: true, follow: true });
    expect(metadata.alternates?.canonical).toBeUndefined();
    expect(Array.isArray(metadata.keywords)).toBe(true);
    expect(metadata.openGraph).toMatchObject({
      siteName: "Tollywood Analysis",
      locale: "en_IN",
      type: "website",
    });
    expect(metadata.twitter).toMatchObject({
      card: "summary",
    });
  });

  it("app/manifest.ts returns a valid Web App Manifest for tollyanalysis.com", () => {
    const m = manifest();
    expect(m.name).toContain(SITE_NAME);
    expect(m.short_name).toBe("TollyAnalysis");
    expect(m.start_url).toBe("/");
    expect(m.display).toBe("standalone");
    expect(m.background_color).toBe("#fffdf9");
    expect(m.theme_color).toBe("#fffdf9");
    expect(m.icons).toEqual([
      expect.objectContaining({ src: "/icon.svg", type: "image/svg+xml" }),
    ]);
    expect(m.shortcuts?.length).toBeGreaterThanOrEqual(3);
    // Shortcuts point at live pages, never at the old URLs that redirect.
    for (const sc of m.shortcuts ?? []) expect(["/rankings", "/star-score", "/trends", "/tolly-index"]).not.toContain(sc.url);
  });

  it("app/robots.ts allows public crawling, disallows /admin and /api, and references canonical sitemap", () => {
    const robotsConfig = robots();
    const rules = Array.isArray(robotsConfig.rules) ? robotsConfig.rules : [robotsConfig.rules];
    const wildcardRule = rules.find((r) => r.userAgent === "*");

    expect(wildcardRule).toBeDefined();
    expect(wildcardRule?.allow).toBe("/");
    expect(wildcardRule?.disallow).toEqual(expect.arrayContaining(["/admin", "/api/"]));
    expect(robotsConfig.sitemap).toBe("https://tollyanalysis.com/sitemap.xml");
  });

  it("app/sitemap.ts emits canonical https://tollyanalysis.com URLs for static routes, hero, director and film pages, and annexure pages", async () => {
    expect(BASE_URL).toBe("https://tollyanalysis.com");
    expect(STATIC_ROUTES.length).toBeGreaterThanOrEqual(21);
    expect((STATIC_ROUTES as readonly string[]).includes("/annexure/methodology")).toBe(false);

    const entries = await sitemap();
    const urls = new Set(entries.map((entry) => entry.url));
    expect(entries.length).toBeGreaterThan(2000);

    // Redirecting routes must not appear in the sitemap
    for (const old of ["/annexure/methodology", "/tolly-index", "/star-score", "/rankings", "/trends"]) expect(urls.has(`https://tollyanalysis.com${old}`)).toBe(false);

    // Static routes
    for (const path of ["", "/heroes", "/directors", "/compare", "/friday", "/calls", "/releases", "/films", "/careers", "/contact", "/methodology", "/privacy", "/terms"]) {
      expect(urls.has(`https://tollyanalysis.com${path}`)).toBe(true);
    }

    // Dynamic hero, director and film routes
    expect(urls.has("https://tollyanalysis.com/hero/prabhas")).toBe(true);
    expect(urls.has("https://tollyanalysis.com/hero/allu-arjun")).toBe(true);
    expect(urls.has("https://tollyanalysis.com/director/s-s-rajamouli")).toBe(true);
    expect([...urls].some((u) => u.startsWith("https://tollyanalysis.com/film/"))).toBe(true);

    // Annexure hero routes have lower priority than primary hero profiles
    expect(urls.has("https://tollyanalysis.com/annexure/heroes/prabhas")).toBe(true);
    const homeEntry = entries.find((e) => e.url === "https://tollyanalysis.com");
    const prabhasEntry = entries.find((e) => e.url === "https://tollyanalysis.com/hero/prabhas");
    const prabhasAnnexureEntry = entries.find((e) => e.url === "https://tollyanalysis.com/annexure/heroes/prabhas");
    expect(homeEntry?.priority).toBe(1);
    expect(prabhasEntry?.priority).toBeGreaterThan(prabhasAnnexureEntry?.priority ?? 1);

    // Excluded private/API routes, no duplicates
    expect(urls.size).toBe(entries.length);
    for (const url of urls) {
      expect(url.startsWith("https://tollyanalysis.com")).toBe(true);
      expect(url.includes("/admin")).toBe(false);
      expect(url.includes("/api")).toBe(false);
    }
  });
});

describe("Old URLs (one ranking on /heroes, Trends inside Releases)", () => {
  it("next.config rewrites /releases?year=…&type=… and shared /compare pairs to their own pages", async () => {
    const r = await nextConfig.rewrites!();
    const before = (Array.isArray(r) ? r : r.beforeFiles) ?? [];
    const dest = before.map((x) => `${x.source} ${x.has?.map((h) => h.key).join("+")} -> ${x.destination}`);
    expect(dest).toEqual(
      expect.arrayContaining([
        "/releases year+type -> /releases/y/:year/:type",
        "/releases year -> /releases/y/:year/all",
        "/releases type -> /releases/y/now/:type",
        "/compare heroes -> /compare/v",
        "/compare h -> /compare/v",
      ]),
    );
  });

  it("next.config redirects /rankings, /star-score, /tolly-index and /trends permanently", async () => {
    const rules = await nextConfig.redirects!();
    const to = Object.fromEntries(rules.map((r) => [r.source, r]));
    for (const [from, dest] of [["/rankings", "/heroes"], ["/star-score", "/heroes"], ["/tolly-index", "/heroes"], ["/trends", "/releases"]] as const) {
      expect(to[from]?.destination).toBe(dest);
      expect(to[from]?.permanent).toBe(true);
    }
  });

  it("next.config sends old links that still get visits to a live page", async () => {
    const rules = await nextConfig.redirects!();
    const to = Object.fromEntries(rules.map((r) => [r.source, r]));
    for (const [from, dest] of [
      ["/changelog", "/annexure/changelog"],
      ["/hero/dulquer-salmaan", "/heroes"],
      ["/hero/rajinikanth", "/heroes"],
      ["/hero/panja-vaisshnav-tej", "/heroes"],
      ["/hero/vaisshnav-tej", "/heroes"],
    ] as const) {
      expect(to[from]?.destination).toBe(dest);
      expect(to[from]?.permanent).toBe(true);
    }
  });
});

const types = (g: { "@graph": JsonLdNode[] }) => g["@graph"].map((n) => n["@type"]);

describe("Rich SEO metadata & Schema.org JSON-LD architecture (lib/seo.ts)", () => {
  it("serializeJsonLd safely escapes <, >, and & against script-injection while remaining valid JSON", () => {
    const payload = {
      "@context": "https://schema.org",
      "@type": "Person",
      name: "Actor </script><script>alert(1)&foo</script>",
    };
    const serialized = serializeJsonLd(payload);
    expect(serialized).not.toContain("</script>");
    expect(serialized).not.toContain("<script>");
    expect(serialized).toContain("\\u003c/script\\u003e");
    expect(serialized).toContain("\\u0026foo");
    expect(JSON.parse(serialized)).toEqual(payload);
  });

  it("pure Schema.org builders emit valid Organization, WebSite, Dataset, ItemList and BreadcrumbList nodes", () => {
    expect(absoluteUrl("/")).toBe(SITE_URL);
    expect(absoluteUrl("/hero/prabhas")).toBe("https://tollyanalysis.com/hero/prabhas");
    expect(licenseUrl("CC-BY-SA-3.0")).toBe("https://creativecommons.org/licenses/by-sa/3.0/");
    expect(licenseUrl("CC0")).toBe("https://creativecommons.org/publicdomain/zero/1.0/");

    const org = organizationJsonLd();
    const site = websiteJsonLd();
    const dataset = datasetJsonLd({ asOf: "2026-11-17", version: "tolly-v3.0", firstYear: 2000, heroesRanked: 52, heroesTotal: 72, filmsTotal: 1331 });
    const list = itemListJsonLd({
      name: "Top Telugu Heroes",
      path: "/heroes",
      entries: [{ name: "Allu Arjun", path: "/hero/allu-arjun", description: "Tolly Index No. 1" }],
    });
    const crumbs = breadcrumbJsonLd(
      [
        { name: "Home", path: "/" },
        { name: "Prabhas", path: "/hero/prabhas" },
      ],
      "/hero/prabhas"
    );
    const graph = jsonLdGraph(org, site, dataset, list, crumbs, null);

    expect(graph["@context"]).toBe("https://schema.org");
    expect(graph["@graph"]).toHaveLength(5);
    expect(org.sameAs).toEqual(
      expect.arrayContaining([
        "https://www.youtube.com/@Tolly-Analysis",
        "https://github.com/Bharadhwajreddy/TollyAnalysis",
      ])
    );
    expect(dataset["@type"]).toBe("Dataset");
    expect(list["@type"]).toBe("ItemList");
    expect(crumbs["@type"]).toBe("BreadcrumbList");
  });

  it("home metadata keeps the canonical '/' and the top-five card, and its JSON-LD has the site, the dataset and the top ten", async () => {
    expect(homeMetadata.alternates?.canonical).toBe("/");
    expect(homeMetadata.openGraph).toMatchObject({
      url: "https://tollyanalysis.com",
      siteName: "Tollywood Analysis",
      images: [expect.objectContaining({ url: expect.stringMatching(/^\/api\/card\/top5\?/) })],
    });
    const graph = await homeJsonLd();
    expect(types(graph)).toEqual(expect.arrayContaining(["Organization", "WebSite", "Dataset", "ItemList"]));
    const list = graph["@graph"].find((n) => n["@type"] === "ItemList");
    expect(list?.numberOfItems).toBe(10);
    const top = await rankedHeroEntries(1);
    expect(top[0]?.path).toMatch(/^\/hero\//);
  });

  it("per-hero generateMetadata and getHeroSeo give a canonical, the hero card, and entity-linked Person JSON-LD", async () => {
    const prabhasMeta = await generateHeroMetadata({
      params: Promise.resolve({ slug: "prabhas" }),
      searchParams: Promise.resolve({}),
    } as never);
    expect(prabhasMeta.alternates?.canonical).toBe("/hero/prabhas");
    expect(prabhasMeta.description).toContain("Prabhas");
    expect(prabhasMeta.openGraph).toMatchObject({
      type: "profile",
      url: "https://tollyanalysis.com/hero/prabhas",
      siteName: "Tollywood Analysis",
      images: [expect.objectContaining({ url: expect.stringMatching(/^\/api\/card\/hero\?h=prabhas/) })],
    });

    const graph = await getHeroSeo("prabhas", String(prabhasMeta.description));
    expect(graph).not.toBeNull();
    const personNode = graph!["@graph"].find((n) => n["@type"] === "Person");
    expect(personNode?.name).toBe("Prabhas");
    expect(personNode?.sameAs).toEqual(expect.arrayContaining(["https://en.wikipedia.org/wiki/Prabhas", "https://www.wikidata.org/wiki/Q3136554"]));
    // IMDb is named only on /annexure/sources.
    expect(JSON.stringify(graph)).not.toMatch(/imdb/i);
    expect(types(graph!)).toEqual(expect.arrayContaining(["ProfilePage", "Person", "BreadcrumbList", "ItemList"]));

    // Unknown hero fallback disables indexing
    const missingMeta = await generateHeroMetadata({
      params: Promise.resolve({ slug: "non-existent-hero" }),
      searchParams: Promise.resolve({}),
    } as never);
    expect(missingMeta.title).toBe("Hero not found");
    expect(missingMeta.robots).toEqual({ index: false, follow: false });
  });

  it("annexure hero generateMetadata sets a per-hero canonical", async () => {
    const naniAnnexureMeta = await generateAnnexureHeroMetadata({
      params: Promise.resolve({ slug: "nani" }),
      searchParams: Promise.resolve({}),
    } as never);
    expect(naniAnnexureMeta.alternates?.canonical).toBe("/annexure/heroes/nani");
    expect(naniAnnexureMeta.openGraph).toMatchObject({ url: "https://tollyanalysis.com/annexure/heroes/nani" });
  });

  it("per-director generateMetadata and getDirectorSeo emit canonical, Person/BreadcrumbList/ItemList JSON-LD, and safe fallback", async () => {
    const rajamouliMeta = await generateDirectorMetadata({
      params: Promise.resolve({ slug: "s-s-rajamouli" }),
      searchParams: Promise.resolve({}),
    } as never);
    expect(rajamouliMeta.alternates?.canonical).toBe("/director/s-s-rajamouli");
    expect(rajamouliMeta.description).toContain("S. S. Rajamouli");
    expect(rajamouliMeta.openGraph).toMatchObject({
      type: "profile",
      url: "https://tollyanalysis.com/director/s-s-rajamouli",
      siteName: "Tollywood Analysis",
      locale: "en_IN",
    });

    const seo = await getDirectorSeo("s-s-rajamouli", String(rajamouliMeta.description));
    const graph = seo!["@graph"];
    const personNode = graph.find((n) => n["@type"] === "Person");
    const breadcrumbNode = graph.find((n) => n["@type"] === "BreadcrumbList");
    const itemListNode = graph.find((n) => n["@type"] === "ItemList");

    expect(personNode?.name).toBe("S. S. Rajamouli");
    expect(personNode?.jobTitle).toBe("Film Director");
    expect(personNode?.knowsAbout).toEqual(["Telugu cinema", "Tollywood"]);
    expect(personNode?.mainEntityOfPage).toEqual({ "@id": "https://tollyanalysis.com/director/s-s-rajamouli#webpage" });
    expect((breadcrumbNode?.itemListElement as Array<{ name: string }>).map((c) => c.name)).toEqual(["Home", "Directors", "S. S. Rajamouli"]);
    expect(itemListNode?.numberOfItems as number).toBeGreaterThan(0);

    const serialized = serializeJsonLd(seo);
    expect(serialized).not.toContain("<");
    expect(serialized).not.toContain(">");
    expect(JSON.parse(serialized)).toEqual(seo);

    expect(await getDirectorSeo("non-existent-director", "x")).toBeNull();
    const missingMeta = await generateDirectorMetadata({
      params: Promise.resolve({ slug: "non-existent-director" }),
      searchParams: Promise.resolve({}),
    } as never);
    expect(missingMeta.title).toBe("Director not found");
    expect(missingMeta.robots).toEqual({ index: false, follow: false });
  });

  it("per-film metadata and getFilmSeo emit a canonical and a Movie node linked to its heroes", async () => {
    const [{ slug }] = await generateFilmStaticParams();
    const meta = await generateFilmMetadata({ params: Promise.resolve({ slug }), searchParams: Promise.resolve({}) } as never);
    expect(meta.alternates?.canonical).toBe(`/film/${slug}`);
    const graph = await getFilmSeo(slug, String(meta.description));
    const movie = graph!["@graph"].find((n) => n["@type"] === "Movie");
    expect(movie?.url).toBe(`https://tollyanalysis.com/film/${slug}`);
  });

  it("a shared compare pair keeps its own URL; plain /compare is canonical", async () => {
    const plain = await generateCompareMetadata();
    expect(plain.alternates?.canonical).toBe("/compare");
    const pair = await compareMetadata("prabhas,nani", "https://tollyanalysis.com");
    expect(pair.alternates?.canonical).toBeUndefined();
    expect(pair.openGraph).toMatchObject({ images: [expect.objectContaining({ url: expect.stringMatching(/^\/api\/card\/duel\?a=prabhas&b=nani/) })] });
  });

  it("core route metadata exports explicit per-page canonicals, descriptions, OpenGraph URLs, and structured-data entries", async () => {
    const routes: Array<[string, typeof heroesMetadata]> = [
      ["/heroes", heroesMetadata],
      ["/directors", directorsMetadata],
      ["/releases", releasesMetadata],
      ["/friday", fridayMetadata],
      ["/calls", callsMetadata],
      ["/films", filmsMetadata],
      ["/methodology", methodologyMetadata],
      ["/annexure", annexureMetadata],
      ["/careers", careersMetadata],
      ["/contact", contactMetadata],
      ["/privacy", privacyMetadata],
      ["/terms", termsMetadata],
      ["/annexure/sources", annexureSourcesMetadata],
      ["/annexure/registry", annexureRegistryMetadata],
      ["/annexure/coverage", annexureCoverageMetadata],
      ["/annexure/changelog", annexureChangelogMetadata],
      ["/annexure/corrections", annexureCorrectionsMetadata],
      ["/annexure/photo-credits", annexurePhotoCreditsMetadata],
      ["/annexure/heroes", annexureHeroesMetadata],
    ];

    for (const [path, meta] of routes) {
      const titleText =
        typeof meta.title === "string"
          ? meta.title
          : meta.title && typeof meta.title === "object" && "absolute" in meta.title
            ? meta.title.absolute
            : "";
      expect(titleText.trim().length).toBeGreaterThan(0);
      expect(typeof meta.description).toBe("string");
      expect((meta.description as string).trim().length).toBeGreaterThan(30);
      expect(meta.alternates?.canonical).toBe(path);
      expect(meta.openGraph).toMatchObject({
        url: `https://tollyanalysis.com${path}`,
        siteName: "Tollywood Analysis",
        locale: "en_IN",
      });
      // The owner's copy rule holds in search snippets too (docs/design/VOICE.md).
      expect(voiceProblems(stripNames(`${titleText} ${meta.description as string}`))).toEqual([]);
    }

    expect(types(await directorsJsonLd("d"))).toEqual(expect.arrayContaining(["CollectionPage", "BreadcrumbList", "ItemList"]));
    expect(types(await heroesJsonLd("h"))).toEqual(expect.arrayContaining(["CollectionPage", "BreadcrumbList", "ItemList"]));
    expect(types(listingJsonLd({ path: "/contact", name: "Contact us", description: "c", type: "ContactPage" }))).toEqual(expect.arrayContaining(["ContactPage", "BreadcrumbList"]));

    expect(heroSameAs({ wikiArticle: "Nani (actor)", wikidataId: "Q3520529", x: "NameisNani" })).toEqual([
      "https://en.wikipedia.org/wiki/Nani_(actor)",
      "https://www.wikidata.org/wiki/Q3520529",
      "https://x.com/NameisNani",
    ]);
    expect(pageMetadata({ title: "Test", description: "Desc", path: "/test" }).alternates?.canonical).toBe("/test");
    // A page's own share card survives withSeo; only the URL and canonical are forced.
    const kept = withSeo({ title: "T", description: "D", openGraph: { images: [{ url: "/api/card/top5" }] } }, "/x");
    expect(kept.openGraph).toMatchObject({ url: "https://tollyanalysis.com/x", images: [{ url: "/api/card/top5" }] });
  });
});

describe("Build-time SSG pre-rendering for dynamic routes (FR-003)", () => {
  it("app/hero/[slug]/page.tsx generateStaticParams() returns >50 hero slugs including prabhas and nani", async () => {
    const params = await generateHeroStaticParams();
    expect(Array.isArray(params)).toBe(true);
    expect(params.length).toBeGreaterThan(50);

    const slugs = new Set(params.map((p) => p.slug));
    expect(slugs.has("prabhas")).toBe(true);
    expect(slugs.has("nani")).toBe(true);
  });

  it("app/annexure/heroes/[slug]/page.tsx generateStaticParams() returns >50 hero slugs including prabhas and nani", async () => {
    const params = await generateAnnexureHeroStaticParams();
    expect(Array.isArray(params)).toBe(true);
    expect(params.length).toBeGreaterThan(50);

    const slugs = new Set(params.map((p) => p.slug));
    expect(slugs.has("prabhas")).toBe(true);
    expect(slugs.has("nani")).toBe(true);
  });

  it("app/director/[slug]/page.tsx generateStaticParams() returns >50 director slugs including s-s-rajamouli", async () => {
    const params = await generateDirectorStaticParams();
    expect(Array.isArray(params)).toBe(true);
    expect(params.length).toBeGreaterThan(50);

    const slugs = new Set(params.map((p) => p.slug));
    expect(slugs.has("s-s-rajamouli")).toBe(true);
  });

  it("app/film/[slug]/page.tsx generateStaticParams() returns every film", async () => {
    expect((await generateFilmStaticParams()).length).toBeGreaterThan(1000);
  });
});

describe("Cloudflare edge client IP resolution (FR-004)", () => {
  it("prioritizes cf-connecting-ip over x-forwarded-for and x-real-ip", () => {
    const headers = new Headers({
      "cf-connecting-ip": "203.0.113.42",
      "x-forwarded-for": "198.51.100.1, 198.51.100.2",
      "x-real-ip": "192.0.2.99",
    });
    expect(clientIp(headers)).toBe("203.0.113.42");
  });

  it("falls back to x-forwarded-for when cf-connecting-ip is absent, then x-real-ip, then unknown", () => {
    expect(
      clientIp(
        new Headers({
          "x-forwarded-for": " 198.51.100.10 , 198.51.100.20 ",
          "x-real-ip": "192.0.2.99",
        })
      )
    ).toBe("198.51.100.10");

    expect(
      clientIp(
        new Headers({
          "x-real-ip": " 192.0.2.99 ",
        })
      )
    ).toBe("192.0.2.99");

    expect(clientIp(new Headers())).toBe("unknown");
  });
});

describe("Bing Webmaster verification & IndexNow configuration (FR-008)", () => {
  it("app/layout.tsx declares the msvalidate.01 Bing verification meta tag and public/ hosts the matching IndexNow key file", () => {
    expect(metadata.verification?.other?.["msvalidate.01"]).toBe("67320882F622547CD076E83EED0C41E2");

    const key = "966a3d36f9fb496db085a6e167d01f86";
    const keyFile = readFileSync(resolve(process.cwd(), "public", `${key}.txt`), "utf8").trim();
    expect(keyFile).toBe(key);
  });
});
