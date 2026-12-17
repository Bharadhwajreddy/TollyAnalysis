import type { Metadata } from "next";
import { Dashboard } from "@/components/dashboard/dashboard";
import { HeroesBoard } from "@/components/heroes/board";
import { PageBand } from "@/components/scorecard/page-band";
import { DATA_MODE } from "@/lib/env";
import { tollyIndexEnabled } from "@/lib/features";
import { getHeroesPage } from "@/lib/heroes/data";
import { getDashboardData } from "@/lib/repositories";

export const metadata: Metadata = {
  title: "Heroes",
  description: "The full Tolly Index leaderboard. Where does your hero stand?",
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
              <dt>Hand check</dt>
              <dd>{d.outside.length}</dd>
            </div>
          </dl>
        }
      >
        <p>
          {top ? `${top.n} is No. 1 right now. ` : ""}Your hero next?
        </p>
      </PageBand>
      <HeroesBoard ranked={d.ranked} unranked={d.unranked} outside={d.outside} asOf={d.asOf} initialQuery={typeof sp.q === "string" ? sp.q : ""} />
    </div>
  );
}
