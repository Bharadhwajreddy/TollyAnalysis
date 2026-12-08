import type { Metadata } from "next";
import { PageHead } from "@/components/scorecard/page-head";
import { DATA_SOURCES, IMDB_ATTRIBUTION, TMDB_NOTICE } from "@/lib/legal/data-licences";
import { getSources } from "@/lib/repositories";

export const metadata: Metadata = { title: "Data credits", description: "Where every number on the site comes from, what each source’s licence lets us do with it, and how many film verdicts lean on each one." };

/** How we get at each source, in plain words. */
const TYPE_LABEL: Record<string, string> = {
  official_api: "Official API",
  licensed_dataset: "Open dataset",
  trade_report: "Trade report",
  platform_press_release: "Streaming platform’s press release",
  manual_editorial: "Read by our editors",
  user_submission: "Reader correction, after review",
  synthetic_demo: "Made-up test data",
};

const ext = (url: string) => /^https?:/.test(url);

export default async function SourcesPage() {
  const sources = await getSources();
  return (
    <div>
      <PageHead
        lite
        kicker="Annexure"
        title={<>Data credits</>}
        sub={<>Credit where it&rsquo;s due. Where our numbers come from, what each licence lets us do with them, and how many film verdicts lean on each source.</>}
      />
      {/* On phones each row becomes a small card (labels from data-l), so nothing scrolls sideways. */}
      <div className="card tblwrap stackwrap" style={{ marginTop: 14 }}>
        <table className="sc plain stack">
          <thead>
            <tr>
              <th scope="col">Source</th>
              <th scope="col">How we use it</th>
              <th scope="col" className="num">
                Results from it
              </th>
              <th scope="col">What we take from it</th>
            </tr>
          </thead>
          <tbody>
            {sources.map((s) => (
              <tr key={s.id}>
                <th scope="row">
                  {s.baseUrl && ext(s.baseUrl) ? (
                    <a href={s.baseUrl} target="_blank" rel="noopener noreferrer nofollow">
                      {s.name} ↗
                    </a>
                  ) : (
                    s.name
                  )}
                </th>
                <td data-l="How we use it">{TYPE_LABEL[s.type] ?? s.type}</td>
                <td data-l="Results from it" className="num">
                  {s.claimCount ? s.claimCount.toLocaleString("en-IN") : <span className="muted">None: facts only</span>}
                </td>
                <td data-l="What we take" className="note">
                  {s.licensingNote}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="disp anx-h2">Licences, and what we owe each source</h2>
      <p className="anx-p">
        Every number here comes with a licence, and every licence comes with conditions. Raw IMDb and TMDB numbers are never shown or published anywhere on the
        site: they go into the Tolly Index and stay there.
      </p>
      <div className="card tblwrap stackwrap" style={{ marginTop: 14 }}>
        <table className="sc plain stack">
          <thead>
            <tr>
              <th scope="col">Source</th>
              <th scope="col">What we use it for</th>
              <th scope="col">Licence</th>
              <th scope="col">What we owe</th>
            </tr>
          </thead>
          <tbody>
            {DATA_SOURCES.map((d) => (
              <tr key={d.name}>
                <th scope="row">
                  {d.url ? (
                    <a href={d.url} target="_blank" rel="noopener noreferrer nofollow">
                      {d.name} ↗
                    </a>
                  ) : (
                    d.name
                  )}
                </th>
                <td data-l="Used for">{d.use}</td>
                <td data-l="Licence">{d.licence}</td>
                <td data-l="What we owe" className="note">
                  {d.obligations}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="anx-fine">
        <p>{IMDB_ATTRIBUTION}</p>
        <p>{TMDB_NOTICE}</p>
        <p>Film and hero facts from Wikipedia (CC BY-SA 4.0) and Wikidata (CC0). Not affiliated with IMDb, TMDB, Wikimedia or any studio or actor.</p>
      </div>
    </div>
  );
}
