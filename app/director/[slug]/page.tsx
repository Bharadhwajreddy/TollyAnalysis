/* eslint-disable @next/next/no-img-element -- small local portraits */
import type { Metadata } from "next";
import Link from "next/link";
import { ByPointer } from "@/components/ui/by-pointer";
import { notFound } from "next/navigation";
import { TicketKey, Tickets } from "@/components/home2/tickets";
import { initials, inr, pct, verdictOf } from "@/components/home2/util";
import { CareerBars } from "@/components/scorecard/career";
import { PageHead, PhStat, Sec } from "@/components/scorecard/page-head";
import { directorPhoto } from "@/lib/director-photos";
import { heroImg, mark } from "@/lib/director-rows";
import { getDirector, getDirectors, MIN_JUDGED } from "@/lib/directors";
import { date, plural } from "@/lib/format";
import { getLedger, isHit, isJudged, longestStreak } from "@/lib/ledger";
import { releasesAsOf } from "@/lib/releases";

/** "3 of 4 hits", or "a hit" / "not a hit" for a single film. */
const hitsOf = (hits: number, judged: number) => (judged === 1 ? (hits ? "a hit" : "not a hit") : `${hits} of ${judged} hits`);

export async function generateMetadata(props: PageProps<"/director/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const d = await getDirector(slug);
  if (!d) return { title: "Director not found" };
  return {
    title: d.judged ? `${d.name} — ${d.hits} of ${d.judged} hits` : `${d.name}, director`,
    description: `${d.name}: ${plural(d.films.length, "Telugu film")} with a tracked hero, ${d.firstYear}–${d.lastYear}, every one with its result and reported gross, and the heroes he made them with.`,
  };
}

export default async function DirectorPage(props: PageProps<"/director/[slug]">) {
  const { slug } = await props.params;
  const [d, all, ledger] = await Promise.all([getDirector(slug), getDirectors(), getLedger()]);
  if (!d) notFound();
  const rankedCount = all.filter((x) => x.ranked).length;

  // His Telugu films since 2000, from the same ledger every page uses.
  const films = (ledger.byDirector.get(d.slug) ?? []).filter((f) => f.language === "te" && f.year >= 2000);
  const judged = films.filter(isJudged);
  const hits = judged.filter(isHit).length;
  const streak = longestStreak(films);
  const withGross = films.filter((f) => f.gross !== null);
  const gross = withGross.reduce((s, f) => s + (f.gross ?? 0), 0);
  const biggest = [...withGross].sort((a, b) => (b.gross ?? 0) - (a.gross ?? 0))[0] ?? null;
  const img = directorPhoto(d.slug);
  const years = d.firstYear === d.lastYear ? String(d.firstYear) : `${d.firstYear}–${d.lastYear}`;

  const byHero = new Map<string, { s: string; n: string; films: typeof films }>();
  for (const f of films) for (const h of f.heroes) byHero.set(h.slug, { s: h.slug, n: h.name, films: [...(byHero.get(h.slug)?.films ?? []), f] });
  const heroes = [...byHero.values()]
    .map((h) => ({ ...h, img: heroImg(h.s), judged: h.films.filter(isJudged).length, hits: h.films.filter(isHit).length }))
    .sort((a, b) => b.films.length - a.films.length || b.hits - a.hits || a.n.localeCompare(b.n));
  const newest = [...films].reverse();
  const career = films.map(mark);
  const blockbusters = judged.filter((f) => f.outcome === "blockbuster").length;
  const flops = judged.filter((f) => f.outcome === "flop" || f.outcome === "disaster").length;

  return (
    <div className="wrap pg">
      <PageHead
        crumb={{ href: "/directors", label: "All directors" }}
        face={img ? <img className="ph-face sq" src={img} alt="" width={84} height={84} /> : <span className="ph-face mono">{initials(d.name)}</span>}
        kicker={`Director · ${years}`}
        title={d.name}
        sub={
          d.ranked ? (
            <>
              No. {d.rank} of the {rankedCount} directors we rank. {plural(films.length, "Telugu film")} with {plural(heroes.length, "hero", "heroes")} we track
              {blockbusters ? `, ${plural(blockbusters, "blockbuster")} among them` : ""}.
            </>
          ) : (
            <>
              Not on the table yet: {d.judged} of the {MIN_JUDGED} results a director needs. {plural(films.length, "Telugu film")} with {plural(heroes.length, "hero", "heroes")} we track.
            </>
          )
        }
        aside={
          <>
            <PhStat accent v={judged.length ? `${hits} of ${judged.length}` : "—"} l="hits, of films with a result" />
            <PhStat v={d.ranked ? `No. ${d.rank}` : "—"} l={d.ranked ? `of ${rankedCount} directors` : "not ranked yet"} />
          </>
        }
      />

      <section className="card sec statrow" aria-label="Career in numbers">
        <div className="st">
          <span className="lbl">Films</span>
          <strong>{films.length}</strong>
          <span className="meta">{years}</span>
        </div>
        <div className="st">
          <span className="lbl">Hits</span>
          <strong>{hits}</strong>
          <span className="meta">
            {flops ? `${plural(flops, "flop")} · ` : ""}
            {films.length - judged.length ? `${films.length - judged.length} without a result` : "every film has a result"}
          </span>
        </div>
        <div className="st">
          <span className="lbl">Hit %</span>
          <strong>{judged.length ? pct(hits / judged.length) : "—"}</strong>
          <span className="meta">{judged.length ? `${hits} of ${judged.length} with a result` : "no results yet"}</span>
        </div>
        <div className="st">
          <span className="lbl">Box office</span>
          <strong>{withGross.length ? inr(gross) : "—"}</strong>
          <span className="meta">{withGross.length ? `reported, from ${plural(withGross.length, "film")}` : "none reported"}</span>
        </div>
        <div className="st wide">
          <span className="lbl">Biggest film</span>
          {biggest ? (
            <>
              <b>
                <Link href={`/film/${biggest.slug}`}>{biggest.title}</Link>
              </b>
              <span className="meta">
                {biggest.year} · {inr(biggest.gross)}
              </span>
            </>
          ) : (
            <strong>—</strong>
          )}
        </div>
        <div className="st">
          <span className="lbl">Best run</span>
          <strong>{streak.length}</strong>
          <span className="meta">{streak.length > 1 && streak.from && streak.to ? `hits in a row, ${streak.from.year === streak.to.year ? streak.from.year : `${streak.from.year}–${streak.to.year}`}` : "hits in a row"}</span>
        </div>
        <div className="st l5">
          <span className="lbl">Last 5</span>
          <Tickets list={career.slice(-5)} label="Last 5 films" />
          <span className="meta">newest on the right</span>
        </div>
      </section>

      <Sec id="career" kicker="Film by film" title="The career" intro={<>One bar per film, oldest on the left. Taller bar, better result. Hollow means it is too early to call, or there is no reported result. <ByPointer touch="Tap a bar to name its film, and again to open it." mouse="Point at a bar to name its film, and click to open it." /></>}>
        <div className="pad">
          <CareerBars films={career} label={`${d.name}: ${plural(films.length, "film")}, film by film`} />
        </div>
        <TicketKey />
      </Sec>

      {heroes.length ? (
        <Sec
          id="heroes"
          kicker="His heroes"
          title="The heroes he works with"
          intro={
            heroes[0].films.length > 1
              ? `Most often with ${heroes[0].n}: ${plural(heroes[0].films.length, "film")}, ${plural(heroes[0].hits, "hit")}.`
              : "One film each, so far."
          }
        >
          <ul className="wkgrid">
            {heroes.map((h) => (
              <li key={h.s} className="wk">
                {h.img ? <img src={h.img} alt="" width={48} height={48} loading="lazy" /> : <span className="mono rd">{initials(h.n)}</span>}
                <div className="wk-t">
                  <b>
                    <Link href={`/hero/${h.s}`}>{h.n}</Link>
                  </b>
                  <span>
                    {plural(h.films.length, "film")} together{h.judged ? ` · ${hitsOf(h.hits, h.judged)}` : ""}
                  </span>
                  <Tickets list={h.films.slice(-8).map(mark)} label={`Films with ${h.n}`} />
                </div>
                <strong className="wk-n">{h.judged ? pct(h.hits / h.judged) : "—"}</strong>
              </li>
            ))}
          </ul>
        </Sec>
      ) : null}

      <Sec id="films" kicker="Every film" title="Films" intro={`Newest first. ${judged.length < films.length ? "Films too recent to judge, direct to OTT or with no reported result don't count towards the hit rate." : ""}`}>
        <div className="tblwrap">
          <table className="sc fl">
            <thead>
              <tr>
                <th className="l">Film</th>
                <th className="l hide-m">Heroes</th>
                <th className="l hide-m">Result</th>
                <th>
                  Gross<small>reported, worldwide</small>
                </th>
              </tr>
            </thead>
            <tbody>
              {newest.map((f) => (
                <tr key={f.slug} className="r">
                  <td className="l">
                    <div className="who">
                      <span className="yr">{f.year}</span>
                      <span>
                        <b>
                          <Link className="nmlink" href={`/film/${f.slug}`}>
                            {f.title}
                          </Link>
                        </b>
                        <small className="fl-date">{f.date ? date(f.date) : f.year}</small>
                        <span className="l5m fl-m">
                          <Tickets list={[mark(f)]} label="Result" />
                          <span className="sub">
                            {f.outcome === "unknown" ? "Not reported" : verdictOf(mark(f))}
                            {f.date ? (
                              <span className="fl-d">
                                {" "}
                                · {date(f.date, { year: false })}
                                <span className="fl-y"> {f.year}</span>
                              </span>
                            ) : (
                              <span className="fl-y"> · {f.year}</span>
                            )}
                          </span>
                        </span>
                        {f.heroes.length ? (
                          <span className="fl-cast">
                            {f.heroes.map((h, j) => (
                              <span key={h.slug}>
                                {j > 0 && ", "}
                                <Link className="nmlink" href={`/hero/${h.slug}`}>
                                  {h.name}
                                </Link>
                              </span>
                            ))}
                          </span>
                        ) : null}
                      </span>
                    </div>
                  </td>
                  <td className="l hide-m">
                    {f.heroes.map((h, j) => (
                      <span key={h.slug}>
                        {j > 0 && ", "}
                        <Link className="nmlink" href={`/hero/${h.slug}`}>
                          {h.name}
                        </Link>
                      </span>
                    ))}
                  </td>
                  <td className="l hide-m">
                    <span className="res">
                      <Tickets list={[mark(f)]} label="Result" />
                      {f.outcome === "unknown" ? "Not reported" : verdictOf(mark(f))}
                    </span>
                  </td>
                  <td>
                    <span className="big">{f.gross !== null ? inr(f.gross) : "—"}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Sec>

      <p className="fine2">
        Telugu films (bilinguals included) since 2000 with one of the heroes we track as lead; dubbed films are left out. A hit is a hit, super hit or blockbuster. Grosses are worldwide, as reported; where reports
        differ we take the lower figure. Data as of {date(releasesAsOf)}. <Link href="/annexure/corrections">Spotted a mistake? →</Link>
      </p>
    </div>
  );
}
