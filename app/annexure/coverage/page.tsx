import type { Metadata } from "next";
import { withSeo } from "@/lib/seo";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { Ticket } from "@/components/home2/tickets";
import { PageHead, PhStat, Sec } from "@/components/scorecard/page-head";
import { getSiteCoverage, type HeroCoverage } from "@/lib/coverage";
import { date, int } from "@/lib/format";
import { FILM_SCOPE } from "@/lib/film-rank";
import { OUTCOME_VAR, type Outcome } from "@/lib/ledger-types";

export const metadata: Metadata = withSeo({
  title: "Annexure · Data coverage",
  description: "How many films have a score, a verdict and a reported gross, and the gaps we are still filling. Missing numbers never count as zero.",
}, "/annexure/coverage");

const share = (n: number, of: number) => (of ? `${Math.round((n / of) * 100)}%` : "–");

interface Part {
  key: string;
  label: string;
  note?: ReactNode;
  n: number;
  color: string;
  mark?: ReactNode;
}

/** One stacked bar and the list under it: each part with its count and share of the whole. */
function Breakdown({ parts, total, label }: { parts: Part[]; total: number; label: string }) {
  return (
    <div className="cov-bd">
      <div className="cov-bar" role="img" aria-label={`${label}: ${parts.map((p) => `${p.label} ${int(p.n)}`).join(", ")}`}>
        {parts
          .filter((p) => p.n > 0)
          .map((p) => (
            <i key={p.key} style={{ "--w": `${(p.n / total) * 100}%`, "--c": p.color } as CSSProperties} />
          ))}
      </div>
      <ul className="cov-list">
        {parts.map((p) => (
          <li key={p.key}>
            <span className="cov-k">
              {p.mark ?? <i className="cov-sw" style={{ "--c": p.color } as CSSProperties} aria-hidden />}
              <span>
                <b>{p.label}</b>
                {p.note ? <small>{p.note}</small> : null}
              </span>
            </span>
            <span className="cov-n">
              <strong>{int(p.n)}</strong>
              <small>{share(p.n, total)}</small>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const GROUP_LABEL: Record<HeroCoverage["group"], string> = {
  ranked: "Ranked in the Tolly Index",
  unranked: "Telugu heroes not ranked yet",
  outside: "Other industries, waiting on a hand check",
};

export default async function CoveragePage() {
  const c = await getSiteCoverage();
  const ix = c.index;
  const twins = c.films - ix.total;

  const scoreParts: Part[] = [
    { key: "complete", label: "Scored", note: "Enough data for a full film score.", n: ix.complete, color: "var(--accent)" },
    { key: "provisional", label: "Provisional", note: "Out in the last two years, so box office and audience are still deciding.", n: ix.provisional, color: "color-mix(in oklab, var(--accent) 45%, var(--surface))" },
    { key: "incomplete", label: "Waiting for data", note: "Shown without a score until the missing piece turns up. We never guess the gap.", n: ix.incomplete, color: "var(--muted)" },
    { key: "excluded", label: "Not a Telugu film", note: "Turned out to be made in another language, so it sits out of the scores.", n: ix.excluded, color: "var(--rule)" },
  ];

  const o = c.outcomes;
  const mk = (k: Outcome) => <Ticket o={k} />;
  const resultParts: Part[] = [
    { key: "blockbuster", label: "Blockbuster", n: o.blockbuster, color: OUTCOME_VAR.blockbuster, mark: mk("blockbuster") },
    { key: "hit", label: "Hit", note: "Hits and super hits.", n: o.hit, color: OUTCOME_VAR.hit, mark: mk("hit") },
    { key: "average", label: "Average", note: "Above and below average too.", n: o.average, color: OUTCOME_VAR.average, mark: mk("average") },
    { key: "flop", label: "Flop", n: o.flop, color: OUTCOME_VAR.flop, mark: mk("flop") },
    { key: "disaster", label: "Disaster", n: o.disaster, color: OUTCOME_VAR.disaster, mark: mk("disaster") },
    { key: "recent", label: "Too new to call", n: o.recent, color: "var(--rule)", mark: mk("recent") },
    { key: "ott", label: "Straight to streaming", note: "No box office to report.", n: o.ott, color: "var(--rule)", mark: mk("ott") },
    { key: "unknown", label: "Result not reported", note: "No trade report we trust has called it yet.", n: o.unknown, color: "var(--rule)", mark: mk("unknown") },
  ];

  const groups = (["ranked", "unranked", "outside"] as const).map((g) => ({ g, rows: c.byHero.filter((h) => h.group === g) }));

  return (
    <div>
      <PageHead
        lite
        kicker={`Annexure · data as of ${date(c.asOf)}`}
        title={<>Data coverage</>}
        sub={<>What we know about every film, and what we are still chasing. A missing number never sneaks in as a zero. The film waits, or sits out that one part.</>}
        aside={
          <>
            <PhStat accent v={int(c.films)} l="films we track" />
            <PhStat v={int(ix.complete)} l="films scored" />
            <PhStat v={int(ix.provisional)} l="provisional" />
          </>
        }
      />

      <Sec id="scores" kicker="Film scores" title="How many films have a score" intro={`The Tolly Index looks at ${int(ix.total)} films. Same counts as on How it works, so nobody can catch us out between pages.`}>
        <Breakdown parts={scoreParts} total={ix.total} label="Film scores" />
        {c.waiting.length ? (
          <div className="cov-sub">
            <b>Why {int(ix.incomplete)} films are waiting</b>
            <ul>
              {c.waiting.map((w) => (
                <li key={w.label}>
                  {w.label}: <span className="tabular">{int(w.n)}</span>
                </li>
              ))}
            </ul>
            <p>A film can be missing more than one thing, so these add up to more than {int(ix.incomplete)}.</p>
          </div>
        ) : null}
        {twins > 0 ? (
          <p className="cov-foot">
            Why {int(ix.total)} here but {int(c.films)} films on the home page? A few films show up twice in our sources, under two spellings or as the Telugu and Tamil
            versions of one shoot. The film list keeps a page for each; the Tolly Index scores the film once, because counting it twice would be cheating.
          </p>
        ) : null}
      </Sec>

      <Sec id="results" kicker="Box office" title="How many films have a result" intro={`Out of the ${int(c.films)} films we track, ${int(c.judged)} have a box-office verdict we are willing to stand behind.`}>
        <Breakdown parts={resultParts} total={c.films} label="Box-office results" />
        <div className="cov-stats">
          <div>
            <strong>{int(c.judged)}</strong>
            <span>with a reported result</span>
          </div>
          <div>
            <strong>{int(c.withGross)}</strong>
            <span>with a reported worldwide gross</span>
          </div>
          <div>
            <strong>{int(c.withBudgetAndGross)}</strong>
            <span>with both a budget and a gross</span>
          </div>
        </div>
        <p className="cov-foot">Hit rates on hero and director pages are hits out of released films. A film with no reported result counts as not a hit. A gross we can’t confirm stays blank. Never counted as zero.</p>
      </Sec>

      <Sec id="ranks" kicker="Films and Telugu films" title="Which films get a rank">
        <div className="cov-stats">
          <div>
            <strong>{int(c.films)}</strong>
            <span>films we track</span>
          </div>
          <div>
            <strong>{int(c.telugu.films)}</strong>
            <span>made in Telugu, with a Telugu hero</span>
          </div>
          <div>
            <strong>{int(c.telugu.scored)}</strong>
            <span>of those with a full score</span>
          </div>
        </div>
        <p className="cov-foot">
          Our film list holds every film released in Telugu with a hero we track in the lead, dubbed films included. Film ranks, on each film page and in the home lists, count only
          films made in Telugu with a Telugu hero. Of those, {int(c.telugu.scored)} have a full score, so a film page reads &ldquo;No. 12 of {int(c.telugu.scored)} {FILM_SCOPE}&rdquo;.
          Dubbed films and films led by heroes from other industries keep their page and their result, but no rank.
        </p>
      </Sec>

      <Sec
        id="heroes"
        kicker="Hero by hero"
        title="What we have for each hero"
        intro={`${int(c.heroes.total)} heroes: ${c.heroes.ranked} ranked${c.heroes.guests ? ` (${c.heroes.guests} of them from other industries)` : ""}, ${c.heroes.unranked} Telugu heroes not ranked yet and ${c.heroes.outside} stars from other industries still waiting on the hand check of their Telugu box office, as on the Heroes page.`}
      >
        <p className="cov-legend">
          <b>Films</b> as lead · <b>Scored</b>: with a full film score · <b>Result</b>: with a box-office result · <b>Gross</b>: with a reported gross
        </p>
        <table className="sc plain cov-t">
          <thead>
            <tr>
              <th scope="col">Hero</th>
              <th scope="col" className="num">
                Films
              </th>
              <th scope="col" className="num">
                Scored
              </th>
              <th scope="col" className="num">
                Result
              </th>
              <th scope="col" className="num">
                Gross
              </th>
            </tr>
          </thead>
          {groups.map(({ g, rows }) => (
            <tbody key={g}>
              <tr className="cov-grp">
                <th scope="colgroup" colSpan={5}>
                  {GROUP_LABEL[g]} · {rows.length}
                </th>
              </tr>
              {rows.map((h) => (
                <tr key={h.slug}>
                  <th scope="row">
                    <Link href={`/annexure/heroes/${h.slug}`}>{h.name}</Link>
                  </th>
                  <td className="num" data-l="films">
                    {h.films}
                  </td>
                  <td className="num" data-l="scored">
                    {h.scored}
                  </td>
                  <td className="num" data-l={h.judged === 1 ? "result" : "results"}>
                    {h.judged}
                  </td>
                  <td className="num" data-l="gross">
                    {h.gross}
                  </td>
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </Sec>
    </div>
  );
}
