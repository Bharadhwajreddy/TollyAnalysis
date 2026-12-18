/* eslint-disable @next/next/no-img-element -- small local portraits */
import type { Metadata } from "next";
import { directorsJsonLd, JsonLd, withSeo } from "@/lib/seo";
import Link from "next/link";
import { DirectorBoard } from "@/components/directors/board";
import { Podium } from "@/components/home2/podium";
import { TicketKey, Tickets } from "@/components/home2/tickets";
import { initials } from "@/components/home2/util";
import { PageHead, PhStat, Sec } from "@/components/scorecard/page-head";
import { PairingsGrid } from "@/components/scorecard/pairings";
import { pairLine } from "@/lib/pair-line";
import { pairName } from "@/lib/voice";
import { directorPhoto } from "@/lib/director-photos";
import { DEFAULT_STATE } from "@/lib/director-board";
import { getDirectorBoard, heroImg, type UpDirector } from "@/lib/director-rows";
import { MIN_JUDGED } from "@/lib/directors";
import { date, int } from "@/lib/format";
import { getPairings } from "@/lib/pairings";
import { releasesAsOf } from "@/lib/releases";

export const metadata: Metadata = withSeo({
  title: "Directors",
  description: "Which Telugu directors deliver hits? Every director since 2000, ranked by hit rate, plus the combos that never miss.",
}, "/directors");

function UpCard({ d }: { d: UpDirector }) {
  const need = MIN_JUDGED - d.judged;
  // A director who also stars in his films (Vishwak Sen) is not "with" himself.
  const self = d.n.toLowerCase().replace(/[^a-z]/g, "");
  const heroes = d.heroes.filter((h) => h.s !== d.s && h.n.toLowerCase().replace(/[^a-z]/g, "") !== self);
  return (
    <li className="upc">
      <div className="upc-hd">
        {d.img ? <img src={d.img} alt="" width={44} height={44} loading="lazy" /> : <span className="mono">{initials(d.n)}</span>}
        <div style={{ minWidth: 0 }}>
          <b>
            <Link href={`/director/${d.s}`}>{d.n}</Link>
          </b>
          <small>
            {d.first === d.last ? d.first : `${d.first}–${d.last}`} · {d.films} {d.films === 1 ? "film" : "films"}
          </small>
        </div>
      </div>
      <div className="upc-row">
        <Tickets list={d.last5} label={`${d.n}’s films`} />
        <span className="upc-rate">{d.judged ? `${d.hits} of ${d.judged} ${d.judged === 1 ? "hit" : "hits"}` : "no result yet"}</span>
      </div>
      <p className="upc-need">
        {need === 1 ? "One verdict away from the table" : `${need} verdicts away from the table`}
        {heroes.length ? (
          <>
            {" · with "}
            {heroes.map((h, i) => (
              <span key={h.s}>
                {i > 0 && ", "}
                <Link href={`/hero/${h.s}`}>{h.n}</Link>
              </span>
            ))}
          </>
        ) : null}
      </p>
    </li>
  );
}

export default async function DirectorsPage() {
  const [board, pairs] = await Promise.all([getDirectorBoard(), getPairings(14)]);
  const { ranked, up } = board;
  const top = ranked[0];
  const thisYear = Number(releasesAsOf.slice(0, 4));
  // Up and coming: still short of four results, but with two or more films and working in the last few years.
  const rising = up.filter((d) => d.films >= 2 && d.last >= thisYear - 4).sort((a, b) => b.last - a.last || b.hits - a.hits || b.films - a.films || a.n.localeCompare(b.n));
  const risingSet = new Set(rising.map((d) => d.s));
  const rest = up.filter((d) => !risingSet.has(d.s)).sort((a, b) => b.films - a.films || a.n.localeCompare(b.n));
  const RISE_SHOWN = 12;

  const most = [...pairs.cells].sort((a, b) => b.n - a.n || b.hits - a.hits)[0];
  const perfect = [...pairs.cells].sort((a, b) => b.n - a.n).find((c) => c !== most && c.n >= 3 && c.hits === c.n);
  const nm = (c: (typeof pairs.cells)[number]) => pairName(pairs.directors[c.d].name, pairs.heroes[c.h].name, pairs.directors[c.d].slug === pairs.heroes[c.h].slug);

  return (
    <div className="wrap pg">
      <JsonLd data={await directorsJsonLd(String(metadata.description))} />
      <PageHead
        kicker="Directors · Telugu films since 2000"
        title={
          <>
            Who makes <em>the hits?</em>
          </>
        }
        sub={
          <>
            Heroes get the whistles. These guys make the film work. {int(board.total)} directors, {int(board.films)} Telugu films, and only {ranked.length} made the table.
          </>
        }
        aside={
          top ? (
            <Podium
              label="Top three directors"
              morph="dface"
              places={[...ranked]
                .sort((a, b) => a.rank - b.rank)
                .slice(0, 3)
                .map((d) => ({ s: d.s, href: `/director/${d.s}`, n: d.n, img: d.img, v: d.idx.toFixed(1), rank: d.rank, tied: false, label: `No. ${d.rank}: ${d.n}, Director Index ${d.idx.toFixed(1)}` }))}
            />
          ) : null
        }
      >
        <div className="ph-aside2">
          <PhStat v={ranked.length} l="directors ranked" />
          <PhStat v={rising.length} l="up and coming" />
        </div>
      </PageHead>

      <DirectorBoard rows={ranked} heroes={board.heroes} init={DEFAULT_STATE} thisYear={thisYear} min={MIN_JUDGED} />

      <Sec
        id="pairs"
        kicker="Hero × director"
        title="Who works with whom"
        intro={
          most ? (
            <>
              Busiest combo is {nm(most)}, {pairLine(most)}.
              {perfect ? ` ${nm(perfect)} went ${perfect.hits} for ${perfect.n}. Not one miss.` : ""}
            </>
          ) : undefined
        }
      >
        <PairingsGrid
          dirs={pairs.directors.map((d) => ({ s: d.slug, n: d.name, img: directorPhoto(d.slug) }))}
          heroes={pairs.heroes.map((h) => ({ s: h.slug, n: h.name, img: heroImg(h.slug) }))}
          cells={pairs.cells}
          max={pairs.max}
        />
      </Sec>

      <Sec
        id="rising"
        kicker="Not ranked yet"
        title="Up and coming"
        intro={`Fresh names since ${thisYear - 4}. One or two more Fridays and they are on the table.`}
      >
        {rising.length ? (
          <>
            <ul className="upgrid">
              {rising.slice(0, RISE_SHOWN).map((d) => (
                <UpCard key={d.s} d={d} />
              ))}
            </ul>
            {rising.length > RISE_SHOWN ? (
              <details className="moredet">
                <summary className="morebtn">
                  <span className="arr" aria-hidden>
                    ▾
                  </span>
                  <span className="t when-closed">Show {rising.length - RISE_SHOWN} more</span>
                  <span className="t when-open">Show fewer</span>
                </summary>
                <ul className="upgrid">
                  {rising.slice(RISE_SHOWN).map((d) => (
                    <UpCard key={d.s} d={d} />
                  ))}
                </ul>
              </details>
            ) : null}
          </>
        ) : (
          <p className="pad muted">No new names right now. Check back after a few Fridays.</p>
        )}
        <TicketKey />
        {rest.length ? (
          <details className="everyone">
            <summary>
              <span className="chev2" aria-hidden />
              Everyone else ({rest.length} directors)
            </summary>
            <ul className="evlist">
              {rest.map((d) => (
                <li key={d.s}>
                  <Link href={`/director/${d.s}`}>{d.n}</Link>{" "}
                  <span>
                    {d.films} {d.films === 1 ? "film" : "films"}
                    {d.judged ? ` · ${d.hits} of ${d.judged} hits` : ""}
                  </span>
                </li>
              ))}
            </ul>
          </details>
        ) : null}
      </Sec>

      <p className="fine2">
        Telugu films since 2000 with our heroes, bilinguals in, dubbed films out. Data as of {date(releasesAsOf)}.{" "}
        <Link href="/methodology">How we count →</Link>
      </p>
    </div>
  );
}
