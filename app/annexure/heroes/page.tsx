/* eslint-disable @next/next/no-img-element -- small local portraits */
import type { Metadata } from "next";
import { withSeo } from "@/lib/seo";
import Link from "next/link";
import { initials } from "@/components/home2/util";
import { PageHead } from "@/components/scorecard/page-head";
import { DATA_MODE } from "@/lib/env";
import { tollyIndexEnabled } from "@/lib/features";
import { plural } from "@/lib/format";
import { getHeroSummaries } from "@/lib/ledger-rows";
import { getTollyHero } from "@/lib/tolly/view";

export const metadata: Metadata = withSeo({
  title: "Annexure · Film-by-film evidence",
  description: "Every ranked hero’s score, opened up part by part, film by film. Receipts ready.",
}, "/annexure/heroes");

export default async function HeroIndexPage() {
  const real = DATA_MODE === "real" && tollyIndexEnabled();
  const heroes = (await getHeroSummaries())
    .filter((h) => h.films > 0)
    .map((h) => ({ ...h, rank: real ? (getTollyHero(h.slug)?.rank ?? null) : null }))
    .sort((a, b) => a.name.localeCompare(b.name));
  return (
    <div>
      <PageHead
        lite
        kicker="Annexure"
        title={<>Film-by-film evidence</>}
        sub={<>Pick a hero and audit us. His Tolly Index part by part, then every film he led, with its verdict and the page we read it on.</>}
      />
      <ul className="ev-list">
        {heroes.map((h) => (
          <li key={h.slug}>
            <Link href={`/annexure/heroes/${h.slug}`} className="card">
              {h.img ? <img src={h.img} alt="" width={36} height={36} loading="lazy" /> : <span className="mono rd">{initials(h.name)}</span>}
              <b>{h.name}</b>
              <small>
                {plural(h.films, "film")}
                {h.rank ? ` · No. ${h.rank}` : ""}
              </small>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
