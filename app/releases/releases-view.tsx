import type { Metadata } from "next";
import Link from "next/link";
import { Tickets } from "@/components/home2/tickets";
import { PageHead, PhStat, Sec } from "@/components/scorecard/page-head";
import { TypeLinks, YearPicker } from "@/components/scorecard/release-controls";
import { ThisWeek } from "@/components/scorecard/this-week";
import { YearChart } from "@/components/scorecard/year-chart";
import { mark } from "@/lib/director-rows";
import { directorSlug, getDirectors } from "@/lib/directors";
import { DATA_MODE } from "@/lib/env";
import { tollyIndexEnabled } from "@/lib/features";
import { date, int, plural } from "@/lib/format";
import { getHomeData } from "@/lib/home/data";
import { getLedger, isHit, countsInRate, type FilmAtom } from "@/lib/ledger";
import { getHeroSummaries } from "@/lib/ledger-rows";
import { KIND_LABEL, releaseCounts, releasesAsOf, releasesOf, type Release, type ReleaseKind } from "@/lib/releases";

/** The page's title and description: /releases and each year's view (app/releases/y). */
export const RELEASES_META = {
  title: "Releases",
  description: "Every Telugu release since 2000. Theatre, OTT and dubbed, year by year.",
} satisfies Metadata;

/**
 * The year a view asks for ("now" or out of range falls back to the latest year), and its release type.
 * Every view is prerendered: /releases?year=Y&type=T is rewritten to /releases/y/Y/T (next.config.ts).
 */
export function releaseView(yearParam?: string, typeParam?: string): { year: number; type: ReleaseKind | null } {
  const counts = releaseCounts();
  const thisYear = counts[counts.length - 1].year;
  const first = counts[0].year;
  const year = Math.min(thisYear, Math.max(first, Number(yearParam && yearParam !== "now" ? yearParam : thisYear) || thisYear));
  return { year, type: typeParam && typeParam in KIND_LABEL ? (typeParam as ReleaseKind) : null };
}

/** Every view there is: each year, all types and each one type. */
export function releaseViews(): { year: string; type: string }[] {
  const types = ["all", ...Object.keys(KIND_LABEL)];
  return releaseCounts().flatMap((c) => types.map((type) => ({ year: String(c.year), type })));
}

const MONTH = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const KIND_SHORT: Record<ReleaseKind, string> = { theatrical: "Theatres", ott: "Direct to OTT", dubbed: "Dubbed" };

/** Title key for matching a release to a ledger film (same rule as the ledger's own de-duplication). */
const titleKey = (t: string) =>
  t
    .toLowerCase()
    .replace(/\(.*?\)/g, "")
    .replace(/[^a-z0-9]+/g, "");
/** Person key: drop "(actor)"-style notes, keep letters and digits. */
const stripNote = (n: string) => n.replace(/\s*\(.*?\)\s*/g, " ").trim();
const personKey = (n: string) => stripNote(n).toLowerCase().replace(/[^a-z0-9]+/g, "");
const todayIST = () => new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10);

type Person = { slug: string; name: string };
interface Row {
  r: Release;
  film: FilmAtom | null;
  heroes: Person[];
  others: string[];
  director: { slug: string | null; name: string } | null;
}

/** One release: date, title (with its result ticket when it has one), director and cast, and how it released. */
function ReleaseRow({ row }: { row: Row }) {
  const { r, film, heroes, others, director } = row;
  const wiki = r.wiki ? `https://en.wikipedia.org/wiki/${encodeURIComponent(r.wiki.replace(/ /g, "_"))}` : null;
  return (
    <li className="rl">
      <span className="rl-d">
        {r.date ? (
          <>
            <b>{Number(r.date.slice(8, 10))}</b>
            {MONTH[Number(r.date.slice(5, 7)) - 1].slice(0, 3)}
          </>
        ) : (
          "–"
        )}
      </span>
      <span className="rl-m">
        <span className="rl-t">
          {film ? (
            <Link href={`/film/${film.slug}`}>{film.title}</Link>
          ) : wiki ? (
            <a href={wiki} target="_blank" rel="noopener noreferrer" className="ext" title="Opens its Wikipedia article">
              {r.title}
              <span className="ext-i" aria-hidden>
                ↗
              </span>
              <span className="sr"> (Wikipedia article, opens in a new tab)</span>
            </a>
          ) : (
            <span>{r.title}</span>
          )}
        </span>
        <span className="rl-c">
          {director ? <>Dir. {director.slug ? <Link href={`/director/${director.slug}`}>{director.name}</Link> : director.name}</> : null}
          {director && (heroes.length || others.length) ? " · " : null}
          {heroes.map((h, i) => (
            <span key={h.slug}>
              {i > 0 && ", "}
              <Link className="hero" href={`/hero/${h.slug}`}>
                {h.name}
              </Link>
            </span>
          ))}
          {heroes.length && others.length ? ", " : null}
          {others.join(", ")}
        </span>
        {/* Theatres is the default, so only the exceptions get a chip. */}
        {r.kind !== "theatrical" ? (
          <span className={`rl-k k-${r.kind}`}>
            {KIND_SHORT[r.kind]}
            {r.kind === "dubbed" && r.language ? <small> · from {r.language}</small> : null}
          </span>
        ) : null}
      </span>
      <span className="rl-x">{film ? <Tickets list={[mark(film)]} label="Result" /> : null}</span>
    </li>
  );
}

function MonthBlock({ m, rows }: { m: number; rows: Row[] }) {
  return (
    <section className="mo" id={`m-${m}`} aria-labelledby={`m-${m}-h`}>
      <div className="mo-h">
        <h3 id={`m-${m}-h`} className="disp">
          {MONTH[m] ?? "Date not known"}
        </h3>
        <span>{plural(rows.length, "film")}</span>
      </div>
      <ul className="rlist">
        {rows.map((row) => (
          <ReleaseRow key={`${row.r.title}|${row.r.date}`} row={row} />
        ))}
      </ul>
    </section>
  );
}

export async function ReleasesView({ year, type: asked }: { year: number; type: ReleaseKind | null }) {
  const counts = releaseCounts();
  const thisYear = counts[counts.length - 1].year;
  const first = counts[0].year;
  const live = DATA_MODE === "real" && tollyIndexEnabled();
  const [ledger, summaries, directors, home] = await Promise.all([getLedger(), getHeroSummaries(), getDirectors(), live ? getHomeData() : Promise.resolve(null)]);

  const { released, upcoming } = releasesOf(year);
  const cur = counts.find((c) => c.year === year)!;
  // A type with no films that year falls back to All (and its tab is disabled), so the list is never empty by filter.
  const ofKind = (c: (typeof counts)[number], k: ReleaseKind) => (k === "theatrical" ? c.theatrical : k === "ott" ? c.ott : c.dubbed);
  const kind = asked && ofKind(cur, asked) > 0 ? asked : null;
  const kindFor = (c: (typeof counts)[number]) => (kind && ofKind(c, kind) > 0 ? kind : null);
  const list = kind ? released.filter((r) => r.kind === kind) : released;
  const full = counts.filter((c) => !c.partial);
  const peak = full.reduce((a, b) => (b.total > a.total ? b : a));
  const low = full.reduce((a, b) => (b.total < a.total ? b : a));
  const all = counts.reduce((s, c) => s + c.total, 0);
  const notes: Record<number, string> = { [low.year]: "low", [peak.year]: "peak" };
  const c2020 = counts.findIndex((c) => c.year === 2020);
  if (c2020 > 0 && c2020 < counts.length - 1 && counts[c2020].total < counts[c2020 - 1].total && counts[c2020].total < counts[c2020 + 1].total) notes[2020] = "lockdown";

  // Match each release to the ledger (for its result and film page) and its cast to tracked heroes.
  const filmsOfYear = ledger.films.filter((f) => f.year === year);
  const byTitle = new Map(filmsOfYear.map((f) => [titleKey(f.title), f]));
  const heroByKey = new Map(summaries.map((h) => [personKey(h.name), { slug: h.slug, name: h.name }]));
  const directorPages = new Set(directors.map((d) => d.slug));
  const directorName = new Map(directors.map((d) => [d.slug, d.name]));
  const toRow = (r: Release): Row => {
    const film = byTitle.get(titleKey(r.title)) ?? null;
    const heroes: Person[] = [];
    const others: string[] = [];
    const seen = new Set<string>();
    for (const c of r.cast) {
      const k = personKey(c);
      if (!k || seen.has(k)) continue;
      seen.add(k);
      let h = heroByKey.get(k);
      // On a ledger film, also accept a variant spelling of one of its lead heroes ("Ram Charan Teja", "Sudeepa").
      if (!h && film && k.length >= 5)
        h = film.heroes.find((fh) => {
          const hk = personKey(fh.name);
          // ...or the full name with the family name in front ("Nandamuri Balakrishna" for Balakrishna).
          return hk.startsWith(k) || k.startsWith(hk) || hk.includes(k.slice(0, 6)) || (hk.length >= 5 && k.endsWith(hk));
        });
      if (h) {
        if (!heroes.some((x) => x.slug === h.slug)) heroes.push(h);
      } else others.push(stripNote(c));
    }
    for (const fh of film?.heroes ?? []) if (!heroes.some((x) => x.slug === fh.slug)) heroes.unshift(fh);
    const ds = directorSlug(r.director);
    return {
      r,
      film,
      heroes,
      others: others.slice(0, Math.max(1, 3 - heroes.length)),
      director: r.director ? { slug: ds && directorPages.has(ds) ? ds : null, name: (ds && directorName.get(ds)) || r.director } : null,
    };
  };
  const rows = list.map(toRow);

  // Months, newest first: the latest open until about two dozen films show (at most three months), the rest folded.
  const byMonth = new Map<number, Row[]>();
  for (const row of rows) {
    const m = row.r.date ? Number(row.r.date.slice(5, 7)) - 1 : 12;
    byMonth.set(m, [...(byMonth.get(m) ?? []), row]);
  }
  const months = [...byMonth.entries()];
  let open = 0;
  for (let n = 0; open < Math.min(3, months.length) && (open === 0 || n < 24); open++) n += months[open][1].length;
  const openMonths = months.slice(0, open);
  const moreMonths = months.slice(open);

  const tracked = filmsOfYear.filter((f) => (f.date ? f.date <= releasesAsOf : year < thisYear));
  const trackedJudged = tracked.filter(countsInRate);
  const trackedHits = trackedJudged.filter(isHit).length;

  // From the chart, a year jumps down to its list; inside the list (year picker, type tabs) the page stays put.
  const href = (y: number, t: ReleaseKind | null, jump = true) => `/releases?year=${y}${t ? `&type=${t}` : ""}${jump ? "#list" : ""}`;
  const asOfShort = date(releasesAsOf, { year: false });
  const hrefs = Object.fromEntries(counts.map((c) => [c.year, href(c.year, kindFor(c), false)]));

  return (
    <div className="wrap pg">
      <PageHead
        kicker={`Releases · updated ${date(releasesAsOf)}`}
        title={
          <>
            Telugu releases, <em>year by year</em>
          </>
        }
        sub={
          <>
            {int(all)} films since {first}, theatre, OTT and dubbed. {peak.year} was the busiest with {peak.total}, {low.year} the quietest with {low.total}. Collections are on the{" "}
            <Link href="/friday">Friday hub</Link>.
          </>
        }
        aside={
          <>
            <PhStat accent v={counts[counts.length - 1].total} l={`${thisYear} so far, to ${asOfShort}`} />
            <PhStat v={peak.total} l={`in ${peak.year}, the busiest year`} />
            <PhStat v={int(all)} l={`films since ${first}`} />
          </>
        }
      />

      {home ? <ThisWeek films={home.friday.films} heroes={home.friday.heroes} directors={home.friday.directors} builtOn={todayIST()} /> : null}

      <Sec
        id="per-year"
        kicker="Since 2000"
        title="Releases per year"
        intro={
          <>
            {thisYear} has had {counts[counts.length - 1].total} releases till {asOfShort}, and the year isn&rsquo;t done yet.
          </>
        }
      >
        <div className="pad">
          <YearChart data={counts} selected={year} hrefFor={(y) => href(y, kindFor(counts.find((c) => c.year === y)!))} notes={notes} asOf={asOfShort} />
        </div>
      </Sec>

      <section className="card sec" id="list" aria-labelledby="list-h">
        <div className="sec-head lhead">
          <div className="lh-y">
            <span className="kicker">The films of</span>
            <YearPicker year={year} years={[...counts].reverse().map((c) => ({ y: c.year, n: c.total, partial: c.partial }))} hrefs={hrefs} />
            <p>
              <b>{cur.total}</b> releases{cur.partial ? ` up to ${asOfShort}` : ""}.{" "}
              {[cur.theatrical ? `${cur.theatrical} in theatres` : null, cur.ott ? `${cur.ott} direct to OTT` : null, cur.dubbed ? `${cur.dubbed} dubbed into Telugu` : null].filter(Boolean).join(" · ")}.
              {tracked.length
                ? ` ${plural(tracked.length, "film")} with a hero we track${
                    trackedJudged.length === 1
                      ? `. The one whose run is over ${trackedHits ? "was a hit" : "wasn’t a hit"}`
                      : trackedJudged.length
                        ? `. ${trackedHits} of the ${trackedJudged.length} whose run is over ${trackedHits === 1 ? "was a hit" : "were hits"}`
                        : ""
                  }.`
                : ""}
            </p>
          </div>
          <TypeLinks
            value={kind ?? "all"}
            options={[
              { k: "all", label: "All", short: "All", n: cur.total, href: href(year, null, false) },
              { k: "theatrical", label: "Theatres", short: "Theatres", n: cur.theatrical, href: href(year, "theatrical", false) },
              { k: "ott", label: "Direct to OTT", short: "OTT", n: cur.ott, href: href(year, "ott", false) },
              { k: "dubbed", label: "Dubbed", short: "Dubbed", n: cur.dubbed, href: href(year, "dubbed", false) },
            ]}
          />
        </div>
        {rows.length === 0 ? (
          <p className="pad muted">No {year} films in this category. Try All.</p>
        ) : (
          <div className="months" data-testid="release-list">
            {openMonths.map(([m, l]) => (
              <MonthBlock key={m} m={m} rows={l} />
            ))}
            {moreMonths.length ? (
              <details className="moredet">
                <summary className="morebtn">
                  <span className="arr" aria-hidden>
                    ▾
                  </span>
                  <span className="t when-closed">
                    Show every month · {moreMonths.length} more, {plural(moreMonths.reduce((s, [, l]) => s + l.length, 0), "film")}
                  </span>
                  <span className="t when-open">Show fewer months</span>
                </summary>
                {moreMonths.map(([m, l]) => (
                  <MonthBlock key={m} m={m} rows={l} />
                ))}
              </details>
            ) : null}
          </div>
        )}
        {upcoming.length ? (
          <details className="everyone">
            <summary>
              <span className="chev2" aria-hidden />
              Coming later in {year}: {plural(upcoming.length, "film")} announced
            </summary>
            <ul className="rlist">
              {upcoming.map((r) => (
                <ReleaseRow key={`${r.title}|${r.date}`} row={toRow(r)} />
              ))}
            </ul>
          </details>
        ) : null}
      </section>

      <Sec
        id="adds-up"
        kicker="How we count"
        title="How the total adds up"
        intro={
          <>
            Wikipedia&rsquo;s list of Telugu films for each year (CC BY-SA 4.0), plus the ones it missed, plus the dubbed films. Old years are patchy, some small films never got written down anywhere. Know a film we
            missed? <Link href="/contact">Tell us</Link>.
          </>
        }
      >
        <div className="tblwrap" data-testid="release-check">
          <table className="sc recon">
            <thead>
              <tr>
                <th className="l">Year</th>
                <th className="rc-d">Wikipedia list</th>
                <th className="rc-d">
                  + Telugu<small>it misses</small>
                </th>
                <th className="rc-d">
                  + Dubbed<small>into Telugu</small>
                </th>
                <th className="rc-m">Wikipedia + missed + dubbed</th>
                <th>= All</th>
              </tr>
            </thead>
            <tbody>
              {[...counts].reverse().map((c) => (
                <tr key={c.year} className={`r${c.year === year ? " me" : ""}`}>
                  <td className="l">
                    <Link className="nmlink" href={href(c.year, null)} scroll={false} transitionTypes={["same-page"]}>
                      {c.year}
                    </Link>
                    {c.partial ? <span className="sub" style={{ display: "inline" }}> so far</span> : null}
                  </td>
                  <td className="rc-d">{c.wikipedia}</td>
                  <td className="rc-d">{c.extra ? `+${c.extra}` : "–"}</td>
                  <td className="rc-d">{c.dubbed ? `+${c.dubbed}` : "–"}</td>
                  <td className="rc-m">
                    {c.wikipedia} + {c.extra} + {c.dubbed}
                  </td>
                  <td>
                    <span className="big">{c.total}</span>
                  </td>
                </tr>
              ))}
              <tr className="r tot">
                <td className="l">Since {first}</td>
                <td className="rc-d">{int(counts.reduce((s, c) => s + c.wikipedia, 0))}</td>
                <td className="rc-d">+{int(counts.reduce((s, c) => s + c.extra, 0))}</td>
                <td className="rc-d">+{int(counts.reduce((s, c) => s + c.dubbed, 0))}</td>
                <td className="rc-m">
                  {int(counts.reduce((s, c) => s + c.wikipedia, 0))} + {int(counts.reduce((s, c) => s + c.extra, 0))} + {int(counts.reduce((s, c) => s + c.dubbed, 0))}
                </td>
                <td>
                  <span className="big">{int(all)}</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="pad fsrc">A film listed twice on Wikipedia counts once here.</p>
      </Sec>
    </div>
  );
}
