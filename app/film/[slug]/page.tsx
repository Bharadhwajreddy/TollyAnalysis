/* eslint-disable @next/next/no-img-element -- small local portraits */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DirectorBlock, HeroBlock } from "@/components/home2/friday";
import { Poll } from "@/components/home2/poll";
import { Ticket, TicketKey, Tickets } from "@/components/home2/tickets";
import { initials, verdictOf } from "@/components/home2/util";
import { PageHead, Sec } from "@/components/scorecard/page-head";
import { directorPhoto } from "@/lib/director-photos";
import { directorFilms, heroImg, mark } from "@/lib/director-rows";
import { getDirector } from "@/lib/directors";
import { getFilmFacts } from "@/lib/film-facts";
import { FILM_SCOPE, bestOfYear, filmRank } from "@/lib/film-rank";
import { date, int, multiple, plural } from "@/lib/format";
import { moneyLine, yearLine } from "@/lib/voice";
import type { FriDirector, FriHero } from "@/lib/home/types";
import { getLedger, isHit, isJudged, longestStreak, type FilmAtom } from "@/lib/ledger";
import { getHeroSummaries } from "@/lib/ledger-rows";
import { isReleased } from "@/lib/polls";
import { getTollyHero } from "@/lib/tolly/view";

export const dynamicParams = false;

export async function generateStaticParams() {
  return (await getLedger()).films.map((f) => ({ slug: f.slug }));
}

export async function generateMetadata(props: PageProps<"/film/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const f = (await getLedger()).bySlug.get(slug);
  if (!f) return { title: "Film not found" };
  const who = f.heroes.map((h) => h.name).join(", ");
  return {
    title: `${f.title} (${f.year})`,
    description: `${f.title} (${f.year})${who ? ` starring ${who}` : ""}${f.director ? `, directed by ${f.director.name}` : ""}. Hit or flop, what it collected against its budget, how audiences took it, and the form its hero and director walked in with.`,
  };
}

const LANG: Record<string, string> = { te: "Telugu", ta: "Tamil", ma: "Malayalam", ml: "Malayalam", ka: "Kannada", kn: "Kannada", hi: "Hindi", en: "English" };
/** "Wikipedia film article" → "the film's Wikipedia article", for "Reported as a hit by …". */
const sourceName = (label: string) =>
  ({ "Wikipedia film article": "the film's Wikipedia article", "Wikipedia hero article": "the hero's Wikipedia article", "Telugu Wikipedia": "Telugu Wikipedia", "Trade blog (low confidence)": "a trade blog" })[label] ?? label;
const runtime = (m: number) => `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, "0")}m`;
const before = (list: FilmAtom[], f: FilmAtom) => {
  const i = list.findIndex((x) => x.slug === f.slug);
  return i >= 0 ? list.slice(0, i) : list.filter((x) => (x.date ?? `${x.year}-07-01`) < (f.date ?? `${f.year}-07-01`));
};

export default async function FilmPage(props: PageProps<"/film/[slug]">) {
  const { slug } = await props.params;
  const ledger = await getLedger();
  const f = ledger.bySlug.get(slug);
  if (!f) notFound();
  const [facts, summaries, dir] = await Promise.all([getFilmFacts(f), getHeroSummaries(), f.director?.slug ? getDirector(f.director.slug) : Promise.resolve(null)]);
  const qualified = new Set(summaries.filter((s) => s.qualified).map((s) => s.slug));
  const m = mark(f);
  const open = f.outcome === "unknown" || f.outcome === "recent" || f.outcome === "ott";
  const released = isReleased(f.date ?? `${f.year}-01-01`);

  // Each hero and the director as they came in: their record from the films before this one.
  const heroes: FriHero[] = f.heroes.slice(0, 3).map((h) => {
    const prior = before(ledger.byHero.get(h.slug) ?? [], f);
    const j = prior.filter(isJudged);
    const t = getTollyHero(h.slug);
    return {
      s: h.slug,
      n: h.name,
      img: heroImg(h.slug),
      rank: qualified.has(h.slug) ? (t?.rank ?? null) : null,
      idx: qualified.has(h.slug) ? (t?.index ?? null) : null,
      last5: prior.slice(-5).map(mark),
      hits: j.filter(isHit).length,
      judged: j.length,
      run: longestStreak(prior).length,
    };
  });
  const dirAll = dir ? directorFilms(dir, ledger) : [];
  const dirPrior = before(dirAll, f);
  const director: FriDirector | null = f.director
    ? {
        s: dir?.slug ?? null,
        n: dir?.name ?? f.director.name,
        img: dir ? directorPhoto(dir.slug) : null,
        rank: dir?.rank ?? null,
        hits: dirPrior.filter(isJudged).filter(isHit).length,
        judged: dirPrior.filter(isJudged).length,
        films: dirPrior.length,
        last5: dirPrior.slice(-5).map(mark),
      }
    : null;
  // The pairing's whole record, this film included.
  const pairs = dir
    ? f.heroes.map((h) => {
        const together = (ledger.byHero.get(h.slug) ?? []).filter((x) => x.director?.slug === dir.slug);
        const j = together.filter(isJudged);
        return { h, films: together, hits: j.filter(isHit).length, judged: j.length };
      })
    : [];

  // Same universe and ranking as the home Films list (lib/film-rank): Telugu-made films with a Telugu lead.
  const fr = await filmRank(f.slug);
  const yearScored = (await bestOfYear(f.year)).filter((x) => x.score !== null);
  const yearRank = fr.yearRank ?? 0;
  const yearTop = yearScored.slice(0, 6);
  if (yearRank > 6) yearTop.push(f);
  // Every ticket gets its key entry right under it (and only the marks that appear there).
  const teamMarks = [...new Set([...heroes.flatMap((h) => h.last5), ...(director?.films ? director.last5 : []), ...pairs.filter((p) => p.films.length > 1).flatMap((p) => p.films.map(mark))].map((x) => x.o))];
  const yearMarks = [...new Set(yearTop.map((x) => x.outcome))];

  const pillars = facts.pillars
    ? [
        { k: "Audience", hint: "how much the people who watched it liked it", v: facts.pillars.audience },
        { k: "Reach", hint: "how many people watched it and talked about it", v: facts.pillars.reach },
        { k: "Staying power", hint: "whether people still look it up years later", v: facts.pillars.stay },
      ]
    : [];
  const g = f.gross;
  const b = f.budget;
  const scale = g !== null && b !== null ? Math.max(g, b) * 1.06 : null;

  return (
    <div className="wrap pg">
      <PageHead
        crumb={{ href: `/releases?year=${f.year}#list`, label: `Releases of ${f.year}` }}
        kicker={
          <>
            {f.date ? `Released ${date(f.date)}` : `Released ${f.year}`}
            {f.route === "ott" ? " · on streaming" : ""}
          </>
        }
        title={f.title}
        sub={
          <>
            {f.heroes.length ? (
              <>
                Starring{" "}
                {f.heroes.map((h, i) => (
                  <span key={h.slug}>
                    {i > 0 && (i === f.heroes.length - 1 ? " and " : ", ")}
                    <Link href={`/hero/${h.slug}`}>{h.name}</Link>
                  </span>
                ))}
              </>
            ) : null}
            {f.director ? (
              <>
                {" · directed by "}
                {f.director.slug ? <Link href={`/director/${f.director.slug}`}>{f.director.name}</Link> : f.director.name}
              </>
            ) : null}
            {facts.music ? ` · music by ${facts.music}` : ""}
          </>
        }
        aside={
          <div className="ph-res">
            <Ticket o={f.outcome} />
            <strong className={open ? undefined : `o-${f.outcome}`}>{f.outcome === "unknown" ? "Not reported" : verdictOf(m)}</strong>
            <span>{f.score !== null ? `Film score ${f.score.toFixed(1)}` : "No film score yet"}</span>
          </div>
        }
      >
        <div className="ph-tags">
          <span>{f.year}</span>
          {facts.genres.map((x) => (
            <span key={x}>{x}</span>
          ))}
          {facts.runtime ? <span>{runtime(facts.runtime)}</span> : null}
          {f.language !== "te" ? <span>{LANG[f.language] ?? f.language.toUpperCase()} film, released in Telugu</span> : null}
          {f.dubbed ? <span>Dubbed</span> : null}
        </div>
      </PageHead>

      <div className="fgrid">
        <section className="card fbox" aria-labelledby="res-h">
          <span className="kicker">The result</span>
          <h2 id="res-h" className="sr">
            The result
          </h2>
          <div className="fres">
            <Ticket o={f.outcome} />
            <strong className={open ? "open" : `o-${f.outcome}`}>{f.outcome === "unknown" ? "Not reported" : verdictOf(m)}</strong>
          </div>
          {facts.why && facts.quoted ? (
            <blockquote className="fwhy">&ldquo;{facts.why.replace(/^"|"$/g, "")}&rdquo;</blockquote>
          ) : facts.reportedOnly && facts.source ? (
            // The source's sentence is a critic's line, not the result: say who reported the verdict instead.
            <p className="fwhy">
              Reported as {/^[aeiou]/i.test(verdictOf(m)) ? "an" : "a"} {verdictOf(m).toLowerCase()} by{" "}
              {facts.source.url ? (
                <a href={facts.source.url} target="_blank" rel="noopener noreferrer nofollow">
                  {sourceName(facts.source.label)} ↗
                </a>
              ) : (
                sourceName(facts.source.label)
              )}
              .
            </p>
          ) : facts.why ? (
            <p className="fwhy">{facts.why}</p>
          ) : (
            <p className="fwhy muted">Nobody we trust has called this one at the box office yet, so it stays out of every hit rate until someone does.</p>
          )}
          {facts.source && !facts.reportedOnly ? (
            <p className="fsrc">
              Source:{" "}
              {facts.source.url ? (
                <a href={facts.source.url} target="_blank" rel="noopener noreferrer nofollow">
                  {facts.source.label} ↗
                </a>
              ) : (
                facts.source.label
              )}
            </p>
          ) : null}
        </section>

        <section className="card fbox" aria-labelledby="money-h">
          <span className="kicker" id="money-h">
            The money
          </span>
          <div className="fnum">
            <div>
              <strong>{g !== null ? facts.grossText : "—"}</strong>
              <span>gross, reported worldwide</span>
            </div>
            <div>
              <strong>{b !== null ? facts.budgetText : "—"}</strong>
              <span>budget</span>
            </div>
            <div>
              <strong>{facts.multiple !== null ? multiple(facts.multiple) : "—"}</strong>
              <span>{facts.multiple === null ? "no multiple" : facts.multiple >= 1 ? "its budget" : "of its budget"}</span>
            </div>
          </div>
          {scale !== null && g !== null && b !== null ? (
            <div className="mbar" aria-hidden>
              <span className={`mg o-${f.outcome}`} style={{ width: `${(g / scale) * 100}%` }} />
              <span className="mb" style={{ left: `${(b / scale) * 100}%` }}>
                <em>budget</em>
              </span>
            </div>
          ) : null}
          {moneyLine(facts.multiple) ? <p className="fsub">{moneyLine(facts.multiple)}</p> : null}
          <p className="fsrc">All languages added up, as reported, not audited. When two reports disagree we go with the lower figure. No inflated posters here.</p>
        </section>

        <section className="card fbox" aria-labelledby="score-h">
          <span className="kicker" id="score-h">
            Film score
          </span>
          {f.score !== null ? (
            <>
              <div className="fscore">
                <strong>{f.score.toFixed(1)}</strong>
                <span>out of 100</span>
              </div>
              <p className="fsub">
                {fr.rank === null ? `Not ranked: our film ranking covers ${FILM_SCOPE} only` : fr.rank <= 20 ? `No. ${fr.rank}${fr.tied ? " (tied)" : ""} of ${int(fr.of)} ${FILM_SCOPE}` : `Higher than ${Math.min(99, Math.floor(((fr.of - fr.rank) / Math.max(1, fr.of - 1)) * 100))}% of the ${int(fr.of)} ${FILM_SCOPE}`}
                {yearRank ? (yearRank === 1 ? ` · the best of ${f.year}` : ` · No. ${yearRank} of ${yearScored.length} in ${f.year}`) : ""}
              </p>
            </>
          ) : (
            <p className="fsub">{facts.scoreStatus === "provisional" ? "Not scored yet: still too fresh, the audience hasn’t made up its mind." : "Not scored: too little audience data on this one so far."}</p>
          )}
          {pillars.length ? (
            <div className="parts fparts">
              {pillars.map((p) => (
                <div className="part" key={p.k} title={`${p.k}: ${p.hint}`}>
                  <span>{p.k}</span>
                  <span className="track">
                    <i style={{ "--w": `${p.v === null ? 0 : Math.max(2, Math.min(100, p.v))}%` } as React.CSSProperties} />
                  </span>
                  <em>{p.v === null ? "—" : Math.round(p.v)}</em>
                </div>
              ))}
            </div>
          ) : null}
          <p className="fsrc">
            Our own 0–100 score for the film, built from the bars above. Collections don&rsquo;t come into it. <Link href="/methodology">How it works</Link>
          </p>
        </section>
      </div>

      {heroes.length || director ? (
        <Sec id="team" kicker="Where they stood" title="The hero and the director" intro={`The form they walked into ${f.title} with: their films before it, their hit rate and the run they were on.`}>
          <div className="fri-card fteam">
            <div className="fc-grid" style={{ marginTop: 0 }}>
              {heroes.map((h) => (
                <HeroBlock key={h.s} h={h} many={heroes.length > 1} l5Label="Walked in with" />
              ))}
              {director ? <DirectorBlock d={director} l5Label="His films before" /> : null}
            </div>
            {pairs.map((p) => (
              <p className="fc-pair" key={p.h.slug}>
                {p.films.length > 1 ? (
                  <>
                    <b>
                      {p.h.name} and {director?.n}
                    </b>{" "}
                    have made {plural(p.films.length, "film")} together{p.judged ? `: ${p.hits} ${p.hits === 1 ? "hit" : "hits"} from ${p.judged} with a result.` : "."}
                    <Tickets list={p.films.map(mark)} label="Their films together" />
                  </>
                ) : (
                  <>
                    <b>One-time pairing.</b> {p.h.name} hasn&rsquo;t made another film with {director?.n}, not in the films we track.
                  </>
                )}
              </p>
            ))}
          </div>
          {teamMarks.length ? <TicketKey present={teamMarks} /> : null}
        </Sec>
      ) : null}

      <div className="fgrid two">
        <Sec id="year" kicker="That year" title={`Best of ${f.year}`} intro={yearLine(f.title, f.year, yearRank || null, yearScored.length, FILM_SCOPE)} aside={<Link className="cmp" style={{ margin: 0 }} href={`/releases?year=${f.year}#list`}>Every film of {f.year} →</Link>}>
          {yearTop.length ? (
            <div className="tblwrap">
              <table className="sc">
                <tbody>
                  {yearTop.map((x) => {
                    const i = yearScored.findIndex((y) => y.slug === x.slug);
                    const me = x.slug === f.slug;
                    return (
                      <tr key={x.slug} className={`r${me ? " me" : ""}`}>
                        <td className="pos">{i + 1}</td>
                        <td className="l">
                          <div className="who">
                            {x.heroes[0] && heroImg(x.heroes[0].slug) ? <img src={heroImg(x.heroes[0].slug)!} alt="" width={40} height={40} loading="lazy" /> : <span className="mono rd">{initials(x.heroes[0]?.name ?? x.title)}</span>}
                            <span>
                              <b>
                                {me ? (
                                  <>
                                    {x.title} <span className="me-tag">this film</span>
                                  </>
                                ) : (
                                  <Link className="nmlink" href={`/film/${x.slug}`}>
                                    {x.title}
                                  </Link>
                                )}
                              </b>
                              <small>{x.heroes.map((h) => h.name).join(", ")}</small>
                            </span>
                          </div>
                        </td>
                        <td>
                          <Tickets list={[mark(x)]} label="Result" />
                        </td>
                        <td className="score">
                          <div className="scorev">
                            <strong style={{ fontSize: 24 }}>{(x.score as number).toFixed(1)}</strong>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <TicketKey present={yearMarks} />
            </div>
          ) : (
            <p className="pad muted">No film from {f.year} has a score yet. Give the audience time.</p>
          )}
        </Sec>

        <section className="card sec" id="poll" aria-label="Audience poll">
          <div className="fri-card fpoll">
            <span className="kicker">{released ? "Your verdict" : "Before it opens"}</span>
            <Poll slug={f.slug} released={released} title={f.title} />
          </div>
        </section>
      </div>

      <ul className="fine2 ftail">
        {facts.wiki ? (
          <li>
            <a href={facts.wiki} target="_blank" rel="noopener noreferrer nofollow">
              Film article ↗
            </a>
          </li>
        ) : null}
        <li>
          <Link href="/methodology">How we score films</Link>
        </li>
        <li>
          <Link href="/annexure/corrections">Suggest a correction</Link>
        </li>
      </ul>
    </div>
  );
}
