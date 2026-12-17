import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Poll } from "@/components/home2/poll";
import { PageHead, PhStat, Sec } from "@/components/scorecard/page-head";
import { slugify } from "@/lib/directors";
import { getHub, type HubFilm, type HubWeek } from "@/lib/friday/data";
import { daysBetween } from "@/lib/friday/merge";
import { weekWinner } from "@/lib/friday/winner";
import type { Source } from "@/lib/friday/types";
import { date, multiple, plural } from "@/lib/format";
import { VERDICT_LABEL } from "@/lib/ledger-types";
import { pollFilms } from "@/lib/polls";
import "./friday.css";

export const metadata: Metadata = {
  title: "Friday hub",
  description: "This week’s Telugu releases and last week’s collections, day by day, with budget recovery, verdicts and OTT dates. Every number links to the report it came from.",
};

// The page is built from lib/data/friday/weeks.json; rebuilding a few times a day moves "this Friday" along on its own.
export const revalidate = 21600;

const DOW = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const dow = (iso: string) => DOW[new Date(`${iso}T00:00:00Z`).getUTCDay()];
const dm = (iso: string) => date(iso, { year: false });
const IN = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });
/** Crore exactly as reported (up to two decimals): 69.05 → "₹69.05 cr". */
const cr = (n: number) => `₹${IN.format(n)} cr`;
const crRange = (lo: number, hi: number) => (lo === hi ? cr(lo) : `₹${IN.format(lo)}–${IN.format(hi)} cr`);

const KIND: Record<HubFilm["kind"], string> = { theatrical: "In theatres", ott: "Straight to OTT", dubbed: "Dubbed" };
const VERDICT_TONE: Record<string, string> = {
  blockbuster: "bb",
  super_hit: "h",
  hit: "h",
  above_average: "a",
  average: "a",
  below_average: "a",
  flop: "f",
  disaster: "d",
};

/** A source, linked: the outlet's report, and the page that carried it to us. */
function Src({ s }: { s: Source }) {
  const outlet = s.url ? (
    s.url.startsWith("/") ? (
      <Link href={s.url}>{s.name}</Link>
    ) : (
      <a href={s.url} target="_blank" rel="noopener noreferrer">
        {s.name}
        <span aria-hidden> ↗</span>
        <span className="sr"> (opens in a new tab)</span>
      </a>
    )
  ) : (
    <span>{s.name}</span>
  );
  return (
    <span className="fh-src">
      {outlet}
      {s.via ? (
        <>
          {" "}
          via{" "}
          <a href={s.via} target="_blank" rel="noopener noreferrer">
            Wikipedia<span className="sr"> (opens in a new tab)</span>
          </a>
        </>
      ) : null}
    </span>
  );
}

function Title({ f }: { f: HubFilm }) {
  if (f.page) return <Link href={`/film/${f.page}`}>{f.title}</Link>;
  if (f.wiki)
    return (
      <a href={f.wiki} target="_blank" rel="noopener noreferrer" title="Opens its Wikipedia article">
        {f.title}
        <span className="fh-ext" aria-hidden>
          {" "}
          ↗
        </span>
        <span className="sr"> (Wikipedia article, opens in a new tab)</span>
      </a>
    );
  return <>{f.title}</>;
}

function Who({ f }: { f: HubFilm }) {
  const parts: ReactNode[] = [];
  if (f.director) parts.push(<span key="d">Dir. {f.director.slug ? <Link href={`/director/${f.director.slug}`}>{f.director.name}</Link> : f.director.name}</span>);
  const cast: ReactNode[] = [
    ...f.heroes.map((h) => (
      <Link key={h.slug} className="fh-hero" href={`/hero/${h.slug}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {h.img ? <img src={h.img} alt="" width={22} height={22} loading="lazy" /> : null}
        {h.name}
      </Link>
    )),
    ...f.others.map((o) => <span key={o}>{o}</span>),
  ];
  if (cast.length)
    parts.push(
      <span key="c" className="fh-cast">
        {cast.map((c, i) => (
          <span key={i}>
            {i > 0 ? ", " : null}
            {c}
          </span>
        ))}
      </span>,
    );
  if (!parts.length) return <p className="fh-who muted">Cast and crew not listed yet.</p>;
  return (
    <p className="fh-who">
      {parts.map((p, i) => (
        <span key={i}>
          {i > 0 ? " · " : null}
          {p}
        </span>
      ))}
    </p>
  );
}

/** The day of the run a total covers, or the day it was reported. */
const when = (p: { day: number | null; date: string }) => (p.day ? `day ${p.day}, ${dm(p.date)}` : `reported ${dm(p.date)}`);

function Recovery({ f }: { f: HubFilm }) {
  const r = f.recovery;
  const against = r.basis === "break_even" ? "the trade’s break-even" : "the budget";
  if (r.status === "unknown" || r.ratio === null || r.targetCr === null || r.grossCr === null) {
    return (
      <div className="fh-rec is-empty">
        <p className="fh-rec-s">{f.budget || f.breakEven ? "Budget’s known, the collections aren’t. The bar fills when a report lands." : "No budget reported, so no recovery bar. We won’t guess one."}</p>
      </div>
    );
  }
  const left = Math.max(0, r.targetCr - r.grossCr);
  const line =
    r.status === "recovered"
      ? `Past ${against}: ${multiple(r.ratio)} so far. Gross isn’t profit, so this alone doesn’t make it a hit.`
      : r.status === "close"
        ? `Almost there. ${cr(Math.round(left * 100) / 100)} more to match ${against}.`
        : r.status === "halfway"
          ? `Halfway home. ${cr(Math.round(left * 100) / 100)} still to go to match ${against}.`
          : `Long road ahead: ${cr(Math.round(left * 100) / 100)} to go to match ${against}.`;
  const pctText = `${Math.round(r.ratio * 100)}%`;
  const label = r.basis === "break_even" ? "Gross vs break-even" : "Gross vs budget";
  return (
    <div className={`fh-rec st-${r.status}`}>
      <div className="fh-rec-l">
        <span id={`${f.id}-rec`}>{label}</span>
        <b>{pctText}</b>
      </div>
      <div className="fh-bar" role="meter" aria-labelledby={`${f.id}-rec`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={r.fill} aria-valuetext={`${pctText} of ${against}`}>
        <span style={{ width: `${r.fill}%` }} />
      </div>
      <p className="fh-rec-s">
        {line}{" "}
        {r.basis === "budget" ? <span className="fh-fine">The trade judges on distributor share against pre-release business, which nobody has published for this one; the budget is the closest honest yardstick.</span> : null}
      </p>
    </div>
  );
}

function Money({ f }: { f: HubFilm }) {
  return (
    <dl className="fh-money">
      <div>
        <dt>Opening day</dt>
        <dd>
          {f.opening ? (
            <>
              <b>{cr(f.opening.grossCr)}</b>
              <small>worldwide</small>
              <Src s={f.opening.source} />
            </>
          ) : (
            <span className="fh-none">Not reported</span>
          )}
        </dd>
      </div>
      <div>
        <dt>So far</dt>
        <dd>
          {f.latest ? (
            <>
              <b>{cr(f.latest.grossCr)}</b>
              <small>
                {f.latest.scope === "worldwide" ? "worldwide" : "gross, region not stated"} · {when(f.latest)}
              </small>
              <Src s={f.latest.source} />
            </>
          ) : (
            <span className="fh-none">No total reported yet</span>
          )}
        </dd>
      </div>
      <div>
        <dt>Budget</dt>
        <dd>
          {f.budget ? (
            <>
              <b>{crRange(f.budget.lowCr, f.budget.highCr)}</b>
              <Src s={f.budget.source} />
            </>
          ) : (
            <span className="fh-none">Not reported</span>
          )}
        </dd>
      </div>
      {f.breakEven ? (
        <div>
          <dt>Break-even</dt>
          <dd>
            <b>{crRange(f.breakEven.lowCr, f.breakEven.highCr)}</b>
            <small>worldwide gross needed</small>
            <Src s={f.breakEven.source} />
          </dd>
        </div>
      ) : null}
    </dl>
  );
}

/** Running totals as bars, one per report, so the climb shows at a glance. The table below has every figure. */
function DayChart({ f }: { f: HubFilm }) {
  const pts = f.dayWise;
  if (pts.length < 2) return null;
  const max = Math.max(...pts.map((p) => p.grossCr));
  const W = 320;
  const H = 96;
  const gap = 4;
  const bw = Math.min(36, (W - gap * (pts.length - 1)) / pts.length);
  const last = pts[pts.length - 1];
  return (
    <figure className="fh-chart" data-testid="day-chart">
      <svg viewBox={`0 0 ${W} ${H + 18}`} role="img" aria-label={`${f.title}: running total from ${cr(pts[0].grossCr)} to ${cr(last.grossCr)} over ${plural(pts.length, "report")}`}>
        <line x1={0} x2={W} y1={H} y2={H} className="fh-ch-base" />
        {pts.map((p, i) => {
          const h = Math.max(3, (p.grossCr / max) * (H - 18));
          const x = i * (bw + gap);
          return (
            <g key={p.date}>
              <title>{`${p.day ? `Day ${p.day}` : "Report"}, ${dm(p.date)}: ${cr(p.grossCr)}`}</title>
              <rect className="fh-ch-hit" x={x - gap / 2} y={0} width={bw + gap} height={H} />
              <path className={i === pts.length - 1 ? "fh-ch-bar is-last" : "fh-ch-bar"} d={`M${x},${H}V${H - h + 4}q0,-4 4,-4h${bw - 8}q4,0 4,4V${H}Z`} />
              <text className="fh-ch-x" x={x + bw / 2} y={H + 13} textAnchor="middle">
                {p.day ? `D${p.day}` : dm(p.date).split(" ")[0]}
              </text>
            </g>
          );
        })}
        <text className="fh-ch-v" x={Math.min(W - 2, (pts.length - 1) * (bw + gap) + bw / 2)} y={Math.max(11, H - ((last.grossCr / max) * (H - 18)) - 5)} textAnchor={pts.length * (bw + gap) > W - 40 ? "end" : "middle"}>
          {cr(last.grossCr)}
        </text>
      </svg>
      <figcaption className="sr">Running total after each report. The day by day table has every figure and source.</figcaption>
    </figure>
  );
}

function DayWise({ f }: { f: HubFilm }) {
  if (!f.dayWise.length) return null;
  return (
    <details className="fh-days">
      <summary>
        <span className="fh-chev" aria-hidden />
        Day by day · {plural(f.dayWise.length, "report")}
      </summary>
      <div className="fh-tbl">
        <table>
          <caption className="sr">Reported running totals for {f.title}, oldest first</caption>
          <thead>
            <tr>
              <th scope="col">Day</th>
              <th scope="col">Total so far</th>
              <th scope="col">Since last report</th>
              <th scope="col">Source</th>
            </tr>
          </thead>
          <tbody>
            {f.dayWise.map((p) => (
              <tr key={p.date}>
                <th scope="row">{p.day ? `Day ${p.day}` : "Report"}<small>{dm(p.date)}</small></th>
                <td>
                  {cr(p.grossCr)}
                  {p.scope === "unstated" ? <small>region not stated</small> : null}
                </td>
                <td>{p.added === null ? "—" : `${p.added >= 0 ? "+" : ""}${cr(p.added)}`}</td>
                <td>
                  <Src s={p.source} />
                  {p.editor ? <small>editor-checked</small> : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="fh-fine">Each row is a running total as one outlet reported it, not that day’s takings. Outlets count differently, so a total can dip between reports.</p>
    </details>
  );
}

function OttLine({ f, today }: { f: HubFilm; today: string }) {
  const o = f.ott;
  if (!o) {
    if (!f.released) return null;
    return <p className="fh-ott muted">{f.kind === "ott" ? "Streaming platform not confirmed in our sources yet." : "No OTT date yet. Theatre it is."}</p>;
  }
  return (
    <p className="fh-ott">
      <span className="fh-ott-k">OTT</span>
      {o.date ? (
        o.date <= today ? (
          <>
            Streaming on <b>{o.platform}</b> since {dm(o.date)}.{" "}
          </>
        ) : (
          <>
            Lands on <b>{o.platform}</b> on {dow(o.date)} {dm(o.date)}.{" "}
          </>
        )
      ) : (
        <>
          Streaming rights with <b>{o.platform}</b>; date not announced yet.{" "}
        </>
      )}
      <Src s={o.source} />
    </p>
  );
}

function Verdict({ f }: { f: HubFilm }) {
  if (f.verdict) {
    const tone = VERDICT_TONE[f.verdict.value] ?? "u";
    return (
      <span className={`fh-verdict v-${tone}`}>
        {VERDICT_LABEL[f.verdict.value] ?? f.verdict.value}
        <span className="sr"> (verdict)</span>
      </span>
    );
  }
  if (!f.released) return null;
  return <span className="fh-verdict v-none">No verdict yet</span>;
}

function FilmCard({ f, today, poll }: { f: HubFilm; today: string; poll?: string | null }) {
  const until = daysBetween(today, f.date);
  return (
    <article className="fh-film" id={f.id} aria-labelledby={`${f.id}-t`} data-testid="friday-film">
      <div className="fh-fhead">
        <div className="fh-date" aria-hidden>
          <b>{Number(f.date.slice(8, 10))}</b>
          {MON[Number(f.date.slice(5, 7)) - 1]}
        </div>
        <div className="fh-id">
          <h3 id={`${f.id}-t`} className="fh-title">
            <Title f={f} />
          </h3>
          <Who f={f} />
          <p className="fh-chips">
            <span className="sr">Released {dow(f.date)} {date(f.date)}. </span>
            <span className={`fh-kind k-${f.kind}`}>
              {KIND[f.kind]}
              {f.kind === "dubbed" && f.language ? ` from ${f.language}` : ""}
            </span>
            <Verdict f={f} />
            {f.verdict && f.verdict.source.url && !f.verdict.source.url.startsWith("/") ? <Src s={f.verdict.source} /> : null}
          </p>
        </div>
      </div>
      {f.released ? (
        <>
          <Money f={f} />
          <Recovery f={f} />
          <DayChart f={f} />
          <DayWise f={f} />
        </>
      ) : (
        <p className="fh-soon">
          {until === 0 ? "Opens today." : until === 1 ? "Opens tomorrow." : `Opens ${dow(f.date)}, in ${until} days.`} Numbers come after the first show, not before.
          {f.budget ? (
            <>
              {" "}
              Budget: <b>{crRange(f.budget.lowCr, f.budget.highCr)}</b> <Src s={f.budget.source} />
            </>
          ) : null}
        </p>
      )}
      <OttLine f={f} today={today} />
      {poll ? <Poll slug={poll} released={f.released} title={f.title} /> : null}
    </article>
  );
}

function Films({ week, today, empty, polls }: { week: HubWeek; today: string; empty: ReactNode; polls?: Map<string, string> }) {
  if (!week.films.length) return <p className="pad fh-empty">{empty}</p>;
  return (
    <div className="fh-grid">
      {week.films.map((f) => (
        <FilmCard key={f.id} f={f} today={today} poll={polls?.get(f.id)} />
      ))}
    </div>
  );
}

function Winner({ week }: { week: HubWeek }) {
  const w = weekWinner(week);
  if (!w) return null;
  const l = w.f.latest!;
  const hero = w.f.heroes[0];
  return (
    <div className="card fh-win" data-testid="week-winner">
      <span className="fh-win-k">Week&rsquo;s winner</span>
      {hero?.img ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={hero.img} alt="" width={56} height={56} loading="lazy" />
      ) : (
        <span className="fh-win-c" aria-hidden>
          ★
        </span>
      )}
      <div className="fh-win-t">
        <b>
          <Title f={w.f} />
        </b>
        <p>
          {cr(l.grossCr)} {l.day ? `by day ${l.day}` : `as of ${dm(l.date)}`}. {w.next && w.lead !== null ? (w.lead > 0 ? `Ahead of ${w.next.title} by ${cr(w.lead)}.` : `Level with ${w.next.title}.`) : "Only film with a total on record so far."}
        </p>
        <Src s={l.source} />
      </div>
    </div>
  );
}

export default async function FridayPage() {
  const hub = await getHub();
  const { today, thisWeek, lastWeek, earlier, upcoming } = hub;
  const thisStarted = thisWeek.films.some((f) => f.released);
  const stale = daysBetween(hub.checkedAt, today) > 7;
  const upcomingCount = upcoming.reduce((n, w) => n + w.films.length, 0);
  const tracked = (w: HubWeek) => w.films.filter((f) => f.latest).length;
  // Hit or flop calls for this week's films, under the same key the film pages and home use.
  const known = await pollFilms();
  const polls = new Map(thisWeek.films.map((f) => [f.id, slugify(`${f.title}-${f.date.slice(0, 4)}`)] as const).filter(([, s]) => known.has(s)));

  return (
    <div className="wrap pg fh">
      <PageHead
        kicker={`Friday hub · updated ${date(hub.updatedAt)}`}
        title={
          <>
            Friday at the <em>box office</em>
          </>
        }
        sub={
          <>
            Monday’s collection fights start here. This week’s Telugu releases, last week’s running totals with the report each one came from, and when they land on OTT. No report, no number: we don’t do
            &ldquo;sources say&rdquo;.
          </>
        }
        aside={
          <>
            <PhStat accent v={thisWeek.films.length} l={`${thisWeek.films.length === 1 ? "film opens" : "films open"} Friday ${dm(thisWeek.friday)}`} />
            <PhStat v={`${tracked(lastWeek)}/${lastWeek.films.length}`} l="of last week’s films with a reported total" />
            <PhStat v={upcomingCount} l="films in the next four Fridays" />
          </>
        }
      />

      {stale ? (
        <p className="card fh-stale" role="status">
          Heads up: these numbers were last checked on {date(hub.checkedAt)}, over a week ago. Collections have moved since; take them as of that day.
        </p>
      ) : null}

      <Sec
        id="this-friday"
        kicker={`This Friday · ${dm(thisWeek.friday)}`}
        title="Opening this week"
        intro={
          thisStarted ? (
            <>The week’s films are out. First reports usually land by Saturday; we add them as they come.</>
          ) : (
            <>
              First shows on {dow(thisWeek.friday)} {dm(thisWeek.friday)}. Book the FDFS, the numbers come after.
            </>
          )
        }
        aside={
          <Link href="/releases" className="cmp" style={{ margin: 0 }}>
            Full release calendar →
          </Link>
        }
      >
        <Films week={thisWeek} today={today} polls={polls} empty="No Telugu release is listed for this Friday. A quiet week, so last week’s films get one more weekend." />
      </Sec>

      <Sec
        id="last-friday"
        kicker={`Last Friday · ${dm(lastWeek.friday)}`}
        title="How last week’s films are doing"
        intro={<>Running totals as the trade reported them. A total is the gross so far, worldwide unless we say otherwise, and every figure links to the report.</>}
      >
        <Winner week={lastWeek} />
        <Films week={lastWeek} today={today} empty="Nothing released last Friday, so there’s nothing to count." />
      </Sec>

      {earlier.some((w) => w.films.length) ? (
        <Sec id="earlier" kicker="Still running" title="The Fridays before" intro={<>Older releases, still collecting. Open a week to see where its films stand.</>}>
          <div className="fh-earlier">
            {earlier
              .filter((w) => w.films.length)
              .map((w, i, list) => (
                // The newest week with reported totals starts open: that is where the fresh numbers are.
                <details key={w.friday} className="fh-week" open={list.findIndex((x) => tracked(x) > 0) === i}>
                  <summary>
                    <span className="fh-chev" aria-hidden />
                    <span className="fh-wk">Friday {dm(w.friday)}</span>
                    <span className="fh-wk-n">
                      {plural(w.films.length, "film")}
                      {tracked(w) ? ` · ${tracked(w)} with a reported total` : ""}
                    </span>
                  </summary>
                  <Films week={w} today={today} empty={null} />
                </details>
              ))}
          </div>
        </Sec>
      ) : null}

      <Sec id="upcoming" kicker="Coming up" title="The next four Fridays" intro={<>Dates as announced. Telugu release dates move a lot, so we re-check them every week.</>}>
        <ol className="fh-up">
          {upcoming.map((w) => (
            <li key={w.friday} className="fh-upw">
              <div className="fh-upd">
                <b>{dm(w.friday)}</b>
                <span>in {daysBetween(today, w.friday)} days</span>
              </div>
              {w.films.length ? (
                <ul>
                  {w.films.map((f) => (
                    <li key={f.id}>
                      <span className="fh-upt">
                        <Title f={f} />
                      </span>
                      <span className="fh-upm">
                        {f.date !== w.friday ? `${dow(f.date).slice(0, 3)} ${dm(f.date)} · ` : ""}
                        {f.heroes.length ? (
                          f.heroes.map((h, i) => (
                            <span key={h.slug}>
                              {i > 0 ? ", " : null}
                              <Link href={`/hero/${h.slug}`}>{h.name}</Link>
                            </span>
                          ))
                        ) : f.others.length ? (
                          f.others.slice(0, 2).join(", ")
                        ) : null}
                        {f.director ? ` · Dir. ${f.director.name}` : ""}
                        {f.kind !== "theatrical" ? ` · ${KIND[f.kind]}` : ""}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="fh-none">No Telugu release locked yet. Producers are still playing the date game.</p>
              )}
            </li>
          ))}
        </ol>
      </Sec>

      <Sec id="sources" kicker="Receipts" title="Where these numbers come from">
        <div className="pad fh-how">
          <p>
            Release dates come from Wikipedia&rsquo;s list of Telugu films. Budgets, totals and OTT dates come from each film&rsquo;s Wikipedia article, and we link the trade report that article cites (Zoom TV, Cinema
            Express, T2BLive and the like). Our editors add what Wikipedia hasn&rsquo;t caught yet, always with a link. If nobody has reported a number, the card says so. We never fill a gap with a guess.
          </p>
          <p>
            Verdicts appear only once someone we trust has called them, and the recovery bar measures gross against the budget unless the trade&rsquo;s own break-even figure is on record. Spot a wrong number?{" "}
            <Link href="/contact">Tell us</Link>, with the link.
          </p>
          <p className="fh-stamp" data-testid="friday-stamp">
            Last updated <b>{date(hub.updatedAt)}</b> · sources last checked <b>{date(hub.checkedAt)}</b>
          </p>
        </div>
      </Sec>
    </div>
  );
}
