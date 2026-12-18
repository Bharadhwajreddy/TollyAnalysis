/* eslint-disable @next/next/no-img-element -- small local portraits */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ViewTransition } from "react";
import { TicketKey, Tickets } from "@/components/home2/tickets";
import { initials, inr, pct, verdictOf } from "@/components/home2/util";
import { CareerBars } from "@/components/scorecard/career";
import { PageHead, PhStat, Sec } from "@/components/scorecard/page-head";
import { directorPhoto } from "@/lib/director-photos";
import { heroImg, mark } from "@/lib/director-rows";
import { getDirector, getDirectors, MIN_JUDGED, type Director } from "@/lib/directors";
import { getDirectorSeo, JsonLd, NOT_INDEXED, withSeo } from "@/lib/seo";
import { date, plural } from "@/lib/format";
import { directorBlurb, directorHeroesLine } from "@/lib/voice";
import { getLedger, isHit, countsInRate, longestStreak, type FilmAtom } from "@/lib/ledger";
import { releasesAsOf } from "@/lib/releases";
import { directorHeroes, directorTeluguFilms } from "@/lib/sentences";

/** A film's title, linked to its page, or to Wikipedia for a film without one of our heroes in the lead. */
function FilmLink({ f, className }: { f: FilmAtom; className?: string }) {
  if (f.slug) return <Link className={className} href={`/film/${f.slug}`}>{f.title}</Link>;
  if (f.wiki) return <a className={className} href={f.wiki} target="_blank" rel="noopener noreferrer">{f.title}</a>;
  return <>{f.title}</>;
}

/** Who leads a film: our heroes, linked, or the credited leads of a film without one. */
function Leads({ f }: { f: FilmAtom }) {
  if (!f.heroes.length) return f.cast?.length ? <span className="sub">{f.cast.join(", ")}</span> : null;
  return (
    <>
      {f.heroes.map((h, j) => (
        <span key={h.slug}>
          {j > 0 && ", "}
          <Link className="nmlink" href={`/hero/${h.slug}`}>
            {h.name}
          </Link>
        </span>
      ))}
    </>
  );
}

/** "3 of 4 hits", or "a hit" / "not a hit" for a single film. */
const hitsOf = (hits: number, judged: number) => (judged === 1 ? (hits ? "a hit" : "not a hit") : `${hits} of ${judged} hits`);

export async function generateMetadata(props: PageProps<"/director/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const d = await getDirector(slug);
  if (!d) return { title: "Director not found", robots: NOT_INDEXED };
  return withSeo({ title: d.judged ? `${d.name} · ${d.hits} of ${d.judged} hits` : `${d.name}, director`, description: directorDescription(d) }, `/director/${slug}`, { type: "profile" });
}

/** Every director page is built ahead of time. */
export async function generateStaticParams() {
  return (await getDirectors()).map((d) => ({ slug: d.slug }));
}

/** The search snippet, and the description in his structured data. */
function directorDescription(d: Director): string {
  return `${d.name}, ${plural(d.films.length, "Telugu film")} as director, ${d.firstYear === d.lastYear ? d.firstYear : `${d.firstYear}–${d.lastYear}`}. Every hit, every miss, the grosses and his favourite heroes.`;
}

export default async function DirectorPage(props: PageProps<"/director/[slug]">) {
  const { slug } = await props.params;
  const [d, all, ledger] = await Promise.all([getDirector(slug), getDirectors(), getLedger()]);
  if (!d) notFound();
  const rankedCount = all.filter((x) => x.ranked).length;
  const jsonLd = await getDirectorSeo(slug, directorDescription(d));

  // His Telugu films since 2000, from the same ledger every page uses.
  const films = directorTeluguFilms(ledger, d.slug);
  const judged = films.filter(countsInRate);
  const hits = judged.filter(isHit).length;
  const streak = longestStreak(films);
  const withGross = films.filter((f) => f.gross !== null);
  const gross = withGross.reduce((s, f) => s + (f.gross ?? 0), 0);
  const biggest = [...withGross].sort((a, b) => (b.gross ?? 0) - (a.gross ?? 0))[0] ?? null;
  const img = directorPhoto(d.slug);
  const years = d.firstYear === d.lastYear ? String(d.firstYear) : `${d.firstYear}–${d.lastYear}`;

  const heroes = directorHeroes(films).map((h) => ({ ...h, img: heroImg(h.s) }));
  const newest = [...films].reverse();
  const career = films.map(mark);
  const blockbusters = judged.filter((f) => f.outcome === "blockbuster").length;
  const flops = judged.filter((f) => f.outcome === "flop" || f.outcome === "disaster").length;

  return (
    <div className="wrap pg">
      {jsonLd ? <JsonLd data={jsonLd} /> : null}
      <PageHead
        crumb={{ href: "/directors", label: "All directors" }}
        face={
          // The same name as the face on the directors' podium, so it travels here from there.
          <ViewTransition name={`dface-${slug}`} share="morph" default="none">
            {img ? <img className="ph-face sq" src={img} alt="" width={84} height={84} /> : <span className="ph-face mono">{initials(d.name)}</span>}
          </ViewTransition>
        }
        kicker={`Director · ${years}`}
        title={d.name}
        sub={
          directorBlurb({ ranked: d.ranked, rank: d.rank ?? null, rankedCount, hits, judged: d.ranked ? judged.length : d.judged, minJudged: MIN_JUDGED, films: films.length, heroes: heroes.length, blockbusters })
        }
        aside={
          <>
            <PhStat accent v={judged.length ? `${hits} of ${judged.length}` : "–"} l="hits, of his films" />
            <PhStat v={d.ranked ? `No. ${d.rank}` : "–"} l={d.ranked ? `of ${rankedCount} directors` : "not ranked yet"} />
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
            {films.length - judged.length ? `${films.length - judged.length} still without a verdict` : "every film has a verdict"}
          </span>
        </div>
        <div className="st">
          <span className="lbl">Hit %</span>
          <strong>{judged.length ? pct(hits / judged.length) : "–"}</strong>
          <span className="meta">{judged.length ? `${hits} of ${judged.length} films` : "no release yet"}</span>
        </div>
        <div className="st">
          <span className="lbl">Box office</span>
          <strong>{withGross.length ? inr(gross) : "–"}</strong>
          <span className="meta">{withGross.length ? `reported, from ${plural(withGross.length, "film")}` : "none reported"}</span>
        </div>
        <div className="st wide">
          <span className="lbl">Biggest film</span>
          {biggest ? (
            <>
              <b>
                <FilmLink f={biggest} />
              </b>
              <span className="meta">
                {biggest.year} · {inr(biggest.gross)}
              </span>
            </>
          ) : (
            <strong>–</strong>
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

      <Sec id="career" kicker="Film by film" title="The career" intro={<>Debut to latest. Taller the bar, bigger the hit. Hollow bar means no verdict yet.</>}>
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
            directorHeroesLine(heroes, d.slug)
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
                <strong className="wk-n">{h.judged ? pct(h.hits / h.judged) : "–"}</strong>
              </li>
            ))}
          </ul>
        </Sec>
      ) : null}

      <Sec id="films" kicker="Every film" title="Films" intro={`Newest first.${judged.length < films.length ? " A film still running stays out of the hit rate till its run is over." : ""}`}>
        <div className="tblwrap">
          <table className="sc fl">
            <thead>
              <tr>
                <th className="l">Film</th>
                <th className="l hide-m">Leads</th>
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
                          <FilmLink className="nmlink" f={f} />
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
                        {f.heroes.length || f.cast?.length ? (
                          <span className="fl-cast">
                            <Leads f={f} />
                          </span>
                        ) : null}
                      </span>
                    </div>
                  </td>
                  <td className="l hide-m">
                    <Leads f={f} />
                  </td>
                  <td className="l hide-m">
                    <span className="res">
                      <Tickets list={[mark(f)]} label="Result" />
                      {f.outcome === "unknown" ? "Not reported" : verdictOf(mark(f))}
                    </span>
                  </td>
                  <td>
                    <span className="big">{f.gross !== null ? inr(f.gross) : "–"}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Sec>

      <p className="fine2">
        Every Telugu film he directed since 2000, bilinguals in, whoever the hero. Films without one of our heroes come from Wikidata’s director records and link to their Wikipedia page. Their results are
        what that page says, blank when it says nothing. Dubbed films sit out. Hits, super hits and blockbusters all count as hits. Grosses are worldwide as reported, lower one when reports fight. Data
        as of {date(releasesAsOf)}. <Link href="/annexure/corrections">Spotted a mistake? →</Link>
      </p>
    </div>
  );
}
