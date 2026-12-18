/* eslint-disable @next/next/no-img-element -- small local portraits */
import type { Metadata } from "next";
import Link from "next/link";
import { Banner } from "@/components/home2/banner";
import { Duel } from "@/components/home2/duel";
import { Friday } from "@/components/home2/friday";
import { Leaderboard } from "@/components/home2/leaderboard";
import { Scatter } from "@/components/home2/scatter";
import { DirectorsTable, FilmsTable } from "@/components/home2/tables";
import { initials } from "@/components/home2/util";
import { Dashboard } from "@/components/dashboard/dashboard";
import { TopThree } from "@/components/fans/top-three";
import { DATA_MODE } from "@/lib/env";
import { tollyIndexEnabled, userRankingEnabled } from "@/lib/features";
import { date } from "@/lib/format";
import { getHomeData } from "@/lib/home/data";
import { getDashboardData } from "@/lib/repositories";
import { cardMetadata } from "@/lib/og/meta";
import { homeJsonLd, JsonLd, withSeo } from "@/lib/seo";
import { ShareButton } from "@/components/share/share-button";

/** The end of the page: where to go next, one verb each (the heroes list is "Pick your hero", just above). */
const DIG = [
  { href: "/directors", verb: "Directors' table", note: "The real mass behind the camera", icon: "M3 8h14v8a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1ZM3 8l1.2-4 13 1.4L17 8M7.5 4.4 6.6 8M12 4.9 11.2 8" },
  { href: "/compare", verb: "Line them up", note: "Up to four heroes, face off", icon: "M6 3v14M14 3v14M3 7h6M11 13h6" },
  { href: "/films", verb: "The films", note: "Classics and collection kings", icon: "M4 3h12v14H4ZM4 7h12M4 13h12M7 3v4M7 13v4M13 3v4M13 13v4" },
  { href: "/releases", verb: "Every Friday since 2000", note: "Theatre, OTT and dubbed", icon: "M4 5h12v11H4ZM4 8.5h12M7.5 3v3.5M12.5 3v3.5" },
];

/** The home page unfurls with the top-five podium card. */
export const metadata: Metadata = withSeo(cardMetadata("top5", {}, {
  title: "Who is Tollywood’s biggest hero?",
  description: "Who is the real No. 1 hero of Tollywood? Every film since 2000, hits and flops, in one score. Made by fans, for fans.",
  alt: "The Tolly Index top five on a podium",
  url: "/",
}), "/");

/** Today in India, at render time (the Friday section re-checks the date in the browser). */
const todayIST = () => new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10);

export default async function HomePage() {
  // Demo / live data, or the index switched off: the career dashboard stays the home page.
  if (!tollyIndexEnabled() || DATA_MODE !== "real") return <Dashboard data={await getDashboardData()} />;

  const d = await getHomeData();
  const updated = date(d.asOf);

  return (
    <div className="wrap home" id="top">
      <JsonLd data={await homeJsonLd()} />
      <Banner top={d.heroes.slice(0, 5)} heroes={d.totals.heroes} films={d.totals.films} />
      <Leaderboard
        heroes={d.heroes}
        asOf={d.asOf}
        morph
        tools={<ShareButton kind="top5" align="end" label="Share the top 5" title="Who is Tollywood’s biggest hero?" text={`Tolly Index top five: ${d.heroes.slice(0, 5).map((h) => `${h.rank}. ${h.n}`).join(", ")}.`} />}
      />
      <DirectorsTable dirs={d.dirs} />
      <FilmsTable loved={d.loved} biggest={d.biggest} />
      <Scatter points={d.points} />
      <Friday films={d.friday.films} heroes={d.friday.heroes} directors={d.friday.directors} announced={d.announced} builtOn={todayIST()} />
      <Duel heroes={d.heroes} />
      {userRankingEnabled() ? <TopThree compact heroes={d.heroes.map((h) => ({ s: h.s, n: h.n, img: h.img }))} /> : null}

      <section className="card sec" id="wall" aria-labelledby="wall-h">
        <div className="sec-head">
          <div>
            <span className="kicker">Fan club</span>
            <h2 id="wall-h" className="disp">
              Pick your hero
            </h2>
          </div>
          <Link className="cmp" href="/heroes" style={{ margin: 0 }}>
            All heroes →
          </Link>
        </div>
        {/* Phones: a two-row strip of faces that scrolls sideways. Wider: rows of 12 (24 faces, no orphans). */}
        <div className="wall scroll-row">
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
          More to argue about
        </h2>
        <div className="dtiles">
          {DIG.map((t) => (
            <Link key={t.href} className="card" href={t.href}>
              <svg width="22" height="22" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d={t.icon} />
              </svg>
              <b>{t.verb}</b>
              <small>{t.note}</small>
            </Link>
          ))}
        </div>
        <p className="fine2">
          Film data updated {updated}. <Link href="/methodology">How the score works →</Link>
        </p>
      </section>
    </div>
  );
}
