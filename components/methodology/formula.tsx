import { DIRECTOR_FACTORS, DIRECTOR_MIN_GROSS_FILMS, DIRECTOR_RECENT_PRIOR, DIRECTOR_SUCCESS_PRIOR } from "@/lib/director-index";
import {
  COHORT_YEARS,
  FAME_LOG10_CEILING,
  FAME_LOG10_FLOOR,
  FULL_CONFIDENCE_VOTES,
  HERO_FACTORS,
  HERO_MIN_COMPLETE,
  HERO_MIN_SHARE,
  HERO_PRIOR_FILMS,
  MIN_GROSS_FILMS,
  MIN_GROSS_SHARE,
  RECENT_PRIOR_FILMS,
  REACH_PARTS,
  SUCCESS_PRIOR_FILMS,
  WEIGHTS,
} from "@/lib/tolly/index";

/** Straight quotes from the data files, curled for the page. */
const curl = (s: string) => s.replace(/'/g, "’");
const pct = (x: number) => Math.round(x * 100);
const frac = (x: number) => (Math.abs(x - 2 / 3) < 1e-9 ? "⅔" : Math.abs(x - 1 / 3) < 1e-9 ? "⅓" : String(x));
const bigNum = (log10: number) => (log10 >= 6 ? `${10 ** (log10 - 6)} million` : `${10 ** (log10 - 3)} thousand`);

function Weights({ rows, caption }: { rows: readonly { key: string; label: string; weight: number; how: string }[]; caption: string }) {
  return (
    <div className="fx-tbl">
      <table>
        <caption className="sr">{caption}</caption>
        <thead>
          <tr>
            <th scope="col">Factor</th>
            <th scope="col" className="num">
              Weight
            </th>
            <th scope="col">How it&rsquo;s marked</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((f) => (
            <tr key={f.key} data-factor={f.key}>
              <th scope="row">{curl(f.label)}</th>
              <td className="num">
                <b>{f.weight}</b>
              </td>
              <td>{curl(f.how)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">Total</th>
            <td className="num">
              <b>{rows.reduce((a, f) => a + f.weight, 0)}</b>
            </td>
            <td />
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

/** The Tolly Index, every quantity printed from lib/tolly, so the page can never drift from the maths. */
export function TollyFormula() {
  const w = { rating: pct(WEIGHTS.rating), reach: pct(WEIGHTS.reach), stay: pct(WEIGHTS.stay) };
  const fullAt = Math.log10(FULL_CONFIDENCE_VOTES);
  return (
    <div className="fx" data-testid="tolly-formula">
      <ol className="fx-steps">
        <li>
          <h3>Step 1 · Every film gets marks</h3>
          <p>
            A film fights only its own batch, films from {COHORT_YEARS} {COHORT_YEARS === 1 ? "year" : "years"} either side. So a 2004 film fights {2004 - COHORT_YEARS} to {2004 + COHORT_YEARS} films only.
          </p>
          <p className="fx-eq">
            film = {w.rating}% Rating + {w.reach}% Reach + {w.stay}% Stay
          </p>
          <ul>
            <li>
              <b>Rating</b> is the audience rating out of 10 from a big ratings site. Few votes? It gets pulled toward the batch average.{" "}
              <code>R′ = v÷(v+m)·R + m÷(v+m)·C</code>, where m is the batch&rsquo;s median vote count and C its average rating. Then <code>(R′ − 1) ÷ 9 × 100</code>.
            </li>
            <li>
              <b>Reach</b> is {frac(REACH_PARTS.votes)} how many people voted and {frac(REACH_PARTS.editions)} how many Wikipedia languages have a page on it. Both as a percentile in its batch.
            </li>
            <li>
              <b>Stay</b> is Wikipedia page views today, as a percentile in its batch. Old film still getting searched means it stayed with people.
            </li>
          </ul>
          <p>
            Few votes means less trust, so the film slides to the middle. Trust <code>c = min(1, log₁₀(1 + votes) ÷ {fullAt})</code>, full at {FULL_CONFIDENCE_VOTES.toLocaleString("en-IN")} votes. Final film score{" "}
            <code>= c × film + (1 − c) × batch average</code>.
          </p>
        </li>
        <li>
          <h3>Step 2 · All his films, one audience score</h3>
          <p className="fx-eq">
            audience = (Σ c × film + {HERO_PRIOR_FILMS} × M) ÷ (Σ c + {HERO_PRIOR_FILMS})
          </p>
          <p>
            M is the average of every scored film. Every hero starts with {HERO_PRIOR_FILMS} average films in his record, so two bangers alone can&rsquo;t take him to the top. To get ranked he needs {HERO_MIN_COMPLETE} fully scored
            films, and they must be {pct(HERO_MIN_SHARE)}% of his films with a result.
          </p>
        </li>
        <li>
          <h3>Step 3 · {HERO_FACTORS.length} factors, one Tolly Index</h3>
          <p>Each factor gets 0 to 100 against the other ranked heroes. Then everything goes in the pot in these amounts.</p>
          <Weights rows={HERO_FACTORS} caption={`The ${HERO_FACTORS.length} factors of the Tolly Index and their weights`} />
          <ul>
            <li>
              Hit rates get {SUCCESS_PRIOR_FILMS} extra films at the usual hit rate ({RECENT_PRIOR_FILMS} for recent form). So 2 hits from 2 films won&rsquo;t get a clean 100.
            </li>
            <li>
              Money factors need {MIN_GROSS_FILMS} reported grosses, covering {pct(MIN_GROSS_SHARE)}% of his films.
            </li>
            <li>
              Fame is on a log scale. {bigNum(FAME_LOG10_FLOOR)} followers is 0, {bigNum(FAME_LOG10_CEILING)} is 100.
            </li>
            <li>No data for a factor? It sits out and the rest fill its place. No hero gets a zero for a gap in our data.</li>
          </ul>
        </li>
      </ol>
    </div>
  );
}

/** The Director Index, printed from lib/director-index. */
export function DirectorFormula() {
  return (
    <div className="fx" data-testid="director-formula">
      <p>Same masala, made for the men behind the camera. Every ranked director gets marked on {DIRECTOR_FACTORS.length} things.</p>
      <Weights rows={DIRECTOR_FACTORS} caption={`The ${DIRECTOR_FACTORS.length} factors of the Director Index and their weights`} />
      <ul>
        <li>
          Hit rate gets {DIRECTOR_SUCCESS_PRIOR} extra films at the usual director&rsquo;s rate. Recent form gets {DIRECTOR_RECENT_PRIOR}.
        </li>
        <li>Box office needs {DIRECTOR_MIN_GROSS_FILMS} films with a reported gross. Fewer than that? It sits out and the rest fill in.</li>
        <li>Dead heat? The full number decides, then more films with a verdict, then more hits.</li>
      </ul>
    </div>
  );
}
