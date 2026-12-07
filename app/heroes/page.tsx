import type { Metadata } from "next";
import Link from "next/link";
import { Dashboard } from "@/components/dashboard/dashboard";
import { HeroesBoard } from "@/components/heroes/board";
import { PageBand } from "@/components/scorecard/page-band";
import { DATA_MODE } from "@/lib/env";
import { tollyIndexEnabled } from "@/lib/features";
import { getHeroesPage } from "@/lib/heroes/data";
import { getDashboardData } from "@/lib/repositories";

export const metadata: Metadata = {
  title: "Heroes",
  description: "The full Tolly Index leaderboard: every ranked Telugu hero, sortable by score, box office, hit rate, hits and form, plus the heroes not ranked yet and the stars from other industries.",
};

export default async function HeroesPage(props: PageProps<"/heroes">) {
  if (!tollyIndexEnabled() || DATA_MODE !== "real") return <Dashboard data={await getDashboardData()} />;
  const sp = await props.searchParams;
  const d = await getHeroesPage();
  const all = d.ranked.length + d.unranked.length + d.outside.length;
  const top = d.ranked[0];

  return (
    <div className="wrap pg" id="top">
      <PageBand
        kicker={`Tolly Index · ${all} heroes`}
        title={
          <>
            The full <em>leaderboard</em>
          </>
        }
        aside={
          <dl className="pb-stats">
            <div>
              <dt>Ranked</dt>
              <dd>{d.ranked.length}</dd>
            </div>
            <div>
              <dt>Not ranked yet</dt>
              <dd>{d.unranked.length}</dd>
            </div>
            <div>
              <dt>Other industries</dt>
              <dd>{d.outside.length}</dd>
            </div>
          </dl>
        }
      >
        <p>
          Every hero we track, all in one place. {top ? `${top.n} is on top right now. ` : ""}Sort by score, box office, hit rate, hits or form, find your hero, and open any row for his whole career.
        </p>
        <p className="pb-links">
          <Link href="/compare">Compare heroes →</Link>
          <Link href="/methodology">How it works →</Link>
        </p>
      </PageBand>
      <HeroesBoard ranked={d.ranked} unranked={d.unranked} outside={d.outside} asOf={d.asOf} initialQuery={typeof sp.q === "string" ? sp.q : ""} />
    </div>
  );
}
