import type { Metadata } from "next";
import { JsonLd, listingJsonLd, withSeo } from "@/lib/seo";
import { Suspense } from "react";
import { PageHead, PhStat } from "@/components/scorecard/page-head";
import { FilmsBoard, type BoardFilm } from "@/components/scorecard/films-board";
import { heroImg } from "@/lib/director-rows";
import { int } from "@/lib/format";
import { getLedger } from "@/lib/ledger";
import { getHeroSummaries } from "@/lib/ledger-rows";

export const metadata: Metadata = withSeo({
  title: "Films",
  description: "Every Telugu film since 2000 with our heroes. The most loved, the biggest and the ones that hurt.",
}, "/films");

export default async function FilmsPage() {
  const [ledger, summaries] = await Promise.all([getLedger(), getHeroSummaries()]);
  // Telugu-made films with at least one Telugu lead (the data files a few Tamil films under Telugu), as on the home page.
  const teluguHero = new Set(summaries.filter((s) => s.industry === "telugu").map((s) => s.slug));
  const films: BoardFilm[] = ledger.films.map((f) => ({
    s: f.slug,
    t: f.title,
    y: f.year,
    o: f.outcome,
    v: f.verdict,
    g: f.gross,
    b: f.budget,
    sc: f.score,
    h: f.heroes.map((h) => ({ s: h.slug, n: h.name, img: heroImg(h.slug) })),
    d: f.director?.name ?? null,
    ds: f.director?.slug ?? null,
    te: f.language === "te" && !f.dubbed && f.heroes.some((h) => teluguHero.has(h.slug)),
  }));
  const telugu = films.filter((f) => f.te).length;
  const money = films.filter((f) => f.g !== null && f.b !== null).length;
  return (
    <div className="wrap pg">
      <JsonLd data={listingJsonLd({ path: "/films", name: "Films", description: String(metadata.description) })} />
      <PageHead
        kicker="Films · since 2000"
        title={
          <>
            Every film, <em>by the numbers</em>
          </>
        }
        sub={`${int(telugu)} Telugu films with our heroes, plus ${int(films.length - telugu)} dubbed ones and films from stars next door. What they cost, what they made, and which ones we still rewatch.`}
        aside={
          <>
            <PhStat accent v={int(films.length)} l="films we track" />
            <PhStat v={int(money)} l="with a budget and a gross" />
          </>
        }
      />
      <Suspense fallback={<div className="card sec" style={{ height: 640 }} />}>
        <FilmsBoard films={films} />
      </Suspense>
    </div>
  );
}
