/* eslint-disable @next/next/no-img-element -- small local portraits */
import Link from "next/link";
import { Banner } from "@/components/home2/banner";
import { Duel } from "@/components/home2/duel";
import { Friday } from "@/components/home2/friday";
import { Leaderboard } from "@/components/home2/leaderboard";
import { Scatter } from "@/components/home2/scatter";
import { DirectorsTable, FilmsTable } from "@/components/home2/tables";
import { initials } from "@/components/home2/util";
import { Dashboard } from "@/components/dashboard/dashboard";
import { DATA_MODE } from "@/lib/env";
import { tollyIndexEnabled } from "@/lib/features";
import { date } from "@/lib/format";
import { getHomeData } from "@/lib/home/data";
import { getDashboardData } from "@/lib/repositories";

/** Today in India, at render time (the Friday section re-checks the date in the browser). */
const todayIST = () => new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10);

export default async function HomePage() {
  // Demo / live data, or the index switched off: the career dashboard stays the home page.
  if (!tollyIndexEnabled() || DATA_MODE !== "real") return <Dashboard data={await getDashboardData()} />;

  const d = await getHomeData();
  const updated = date(d.asOf);

  return (
    <div className="wrap home" id="top">
      <Banner top={d.heroes.slice(0, 3)} heroes={d.totals.heroes} films={d.totals.films} />
      <Leaderboard heroes={d.heroes} asOf={d.asOf} />
      <DirectorsTable dirs={d.dirs} />
      <FilmsTable loved={d.loved} biggest={d.biggest} />
      <Scatter points={d.points} />
      <Friday films={d.friday.films} heroes={d.friday.heroes} directors={d.friday.directors} announced={d.announced} builtOn={todayIST()} />
      <Duel heroes={d.heroes} />

      <Link className="card sec allg" href="/heroes">
        <div>
          <span className="kicker">Every graph</span>
          <h2 className="disp">Every chart we have</h2>
          <p>Leaderboards, trade-offs, collections, release numbers and one big table of every figure. For the ones who want all of it.</p>
        </div>
        <span className="plus" aria-hidden>
          +
        </span>
      </Link>

      <section className="card sec" id="wall" aria-labelledby="wall-h">
        <div className="sec-head">
          <div>
            <span className="kicker">The cast</span>
            <h2 id="wall-h" className="disp">
              Pick your hero
            </h2>
          </div>
          <Link className="cmp" href="/heroes" style={{ margin: 0 }}>
            All heroes →
          </Link>
        </div>
        <div className="wall">
          {d.heroes.slice(0, 24).map((h) => (
            <Link key={h.s} href={`/hero/${h.s}`}>
              {h.img ? <img src={h.img} alt="" width={64} height={64} loading="lazy" decoding="async" /> : <span className="mono">{initials(h.n)}</span>}
              <span>{h.n}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="deeper" id="deeper" aria-labelledby="deeper-h">
        <h2 id="deeper-h" className="disp">
          Keep digging
        </h2>
        <div className="dgrid">
          <Link className="card" href="/heroes">
            <h3 className="disp">Full ranking</h3>
            <p>All {d.totals.heroes} ranked heroes and everyone we track, with every number behind the Tolly Index.</p>
            <span>Open →</span>
          </Link>
          <Link className="card" href="/directors">
            <h3 className="disp">Directors</h3>
            <p>Who delivers hits most often, and which hero and director pairs work best.</p>
            <span>Open →</span>
          </Link>
          <Link className="card" href="/compare">
            <h3 className="disp">Compare heroes</h3>
            <p>Line up two, three or four heroes and see where they really differ.</p>
            <span>Open →</span>
          </Link>
          <Link className="card" href="/releases">
            <h3 className="disp">Every release</h3>
            <p>Every Telugu film in theatres, on OTT and dubbed, year by year since 2000.</p>
            <span>Open →</span>
          </Link>
        </div>
        <p className="fine2">
          Film data updated {updated}. <Link href="/methodology">Curious how the score is made? →</Link>
        </p>
      </section>
    </div>
  );
}
