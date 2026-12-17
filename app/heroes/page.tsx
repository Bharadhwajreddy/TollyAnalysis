import type { Metadata } from "next";
import { Dashboard } from "@/components/dashboard/dashboard";
import { TopThree } from "@/components/fans/top-three";
import { HeroesBoard } from "@/components/heroes/board";
import { Podium } from "@/components/home2/podium";
import { PageBand } from "@/components/scorecard/page-band";
import { DATA_MODE } from "@/lib/env";
import { tollyIndexEnabled, userRankingEnabled } from "@/lib/features";
import { getHeroesPage } from "@/lib/heroes/data";
import { getDashboardData } from "@/lib/repositories";

export const metadata: Metadata = {
  title: "Heroes",
  description: "The full Tolly Index leaderboard. Every ranked hero, sortable by score, box office, hit rate, hits or form, plus the heroes still waiting for a rank and the stars from next door.",
};

export default async function HeroesPage(props: PageProps<"/heroes">) {
  if (!tollyIndexEnabled() || DATA_MODE !== "real") return <Dashboard data={await getDashboardData()} />;
  const sp = await props.searchParams;
  const d = await getHeroesPage();
  const all = d.ranked.length + d.unranked.length + d.outside.length;
  const top = d.ranked[0];
  const tied = (r: number) => d.ranked.filter((h) => h.rank === r).length > 1;

  return (
    <div className="wrap pg" id="top">
      <PageBand
        kicker={`Tolly Index · ${all} heroes`}
        title={
          <>
            The full <em>leaderboard</em>
          </>
        }
        podium={
          <Podium
            label="Top three heroes"
            places={d.ranked.slice(0, 3).map((h) => ({
              s: h.s,
              href: `/hero/${h.s}`,
              n: h.n,
              img: h.img,
              v: h.idx.toFixed(1),
              rank: h.rank,
              tied: tied(h.rank),
              label: `${tied(h.rank) ? "Joint " : ""}No. ${h.rank}: ${h.n}, Tolly Index ${h.idx.toFixed(1)}`,
            }))}
          />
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
          Every hero we track, under one roof. {top ? `${top.n} holds the top spot right now; fans of the others, the sort buttons are right there. ` : ""}Search for your hero, re-sort the table any way you like, and open any row for his whole career.
        </p>
      </PageBand>
      <HeroesBoard ranked={d.ranked} unranked={d.unranked} outside={d.outside} asOf={d.asOf} initialQuery={typeof sp.q === "string" ? sp.q : ""} />
      {userRankingEnabled() ? <TopThree heroes={d.ranked.map((h) => ({ s: h.s, n: h.n, img: h.img }))} /> : null}
    </div>
  );
}
