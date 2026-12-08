import type { Metadata } from "next";
import Link from "next/link";
import { PageHead, PhStat } from "@/components/scorecard/page-head";
import { EDITORIALLY_EXCLUDED_NAMES } from "@/lib/constants/roster";
import { int, plural } from "@/lib/format";
import { INDUSTRY } from "@/lib/heroes/data";
import { LEFT_OUT_LABEL, LEFT_OUT_ORDER, type LeftOutKind } from "@/lib/left-out";
import { getRegistry } from "@/lib/repositories";

export const metadata: Metadata = {
  title: "Annexure · Hero registry",
  description: "Every hero we track, how many of his films count as a lead role, and the films we left out, with the reason.",
};

type Row = Awaited<ReturnType<typeof getRegistry>>[number];
const INDUSTRY_ORDER = ["telugu", "tamil", "malayalam", "kannada", "hindi"];

/** The films left out for one hero: a one-line toggle, opening to the films grouped by reason. */
function LeftOut({ r }: { r: Row }) {
  if (!r.leftOut.length) return <span className="reg-none">None</span>;
  const groups = LEFT_OUT_ORDER.map((k) => ({ k, films: r.leftOut.filter((f) => f.kind === k) })).filter((g) => g.films.length);
  return (
    <details className="reg-x">
      <summary>
        <span>
          {plural(r.leftOut.length, "film")} left out
          <span className="reg-why"> · why?</span>
        </span>
      </summary>
      <div className="reg-x-body">
        {groups.map((g) => (
          <div key={g.k} className="reg-g">
            <b>
              {LEFT_OUT_LABEL[g.k as LeftOutKind]} · {int(g.films.length)}
            </b>
            <p>
              {g.films.map((f, i) => (
                <span key={`${f.title}-${f.year}-${i}`}>
                  {i > 0 ? ", " : ""}
                  {f.title}
                  {f.year ? ` (${f.year})` : ""}
                  {f.detail ? <span className="reg-d">: {f.detail}</span> : null}
                </span>
              ))}
            </p>
          </div>
        ))}
      </div>
    </details>
  );
}

export default async function RegistryPage() {
  const rows = (await getRegistry()).sort((a, b) => b.leadFilms - a.leadFilms || a.name.localeCompare(b.name));
  const leads = rows.reduce((s, r) => s + r.leadFilms, 0);
  const left = rows.reduce((s, r) => s + r.leftOut.length, 0);
  const groups = INDUSTRY_ORDER.map((ind) => ({ ind, rows: rows.filter((r) => r.industry === ind) })).filter((g) => g.rows.length);

  return (
    <div>
      <PageHead
        lite
        kicker="Annexure"
        title={<>Hero registry</>}
        sub={<>The full roster. For every hero we track: how many of his films count as a lead role, and which ones we left out and why. Open a hero for his film-by-film evidence.</>}
        aside={
          <>
            <PhStat accent v={int(rows.length)} l="heroes" />
            <PhStat v={int(leads)} l="lead roles counted" />
            <PhStat v={int(left)} l="films left out" />
          </>
        }
      />

      <section className="card sec reg-rules" aria-labelledby="reg-rules-h">
        <div className="sec-head">
          <div>
            <span className="kicker">The rule</span>
            <h2 id="reg-rules-h" className="disp">
              What counts as his film
            </h2>
          </div>
        </div>
        <ul>
          <li>He is the hero of the film, alone or sharing the lead with another hero.</li>
          <li>The film came out in Telugu, made in Telugu or dubbed, on or after 1 January 2000.</li>
          <li>Supporting parts, cameos, guest spots and unreleased films are listed under each hero, but they don&rsquo;t count, however good the cameo was.</li>
        </ul>
        <p className="reg-note">
          {EDITORIALLY_EXCLUDED_NAMES.join(", ")} {EDITORIALLY_EXCLUDED_NAMES.length === 1 ? "is" : "are"} not on the registry, by an editorial decision.
        </p>
      </section>

      {groups.map((g) => (
        <section key={g.ind} className="card sec reg-sec" aria-labelledby={`reg-${g.ind}`}>
          <div className="sec-head">
            <div>
              <span className="kicker">{plural(g.rows.length, "hero", "heroes")}</span>
              <h2 id={`reg-${g.ind}`} className="disp">
                {INDUSTRY[g.ind] ?? g.ind} heroes
              </h2>
              {g.ind !== "telugu" ? <p>Only his films that released in Telugu count here.</p> : null}
            </div>
          </div>
          <table className="sc plain reg">
            <thead>
              <tr>
                <th scope="col">Hero</th>
                <th scope="col" className="num">
                  Lead films
                </th>
                <th scope="col">Left out</th>
              </tr>
            </thead>
            <tbody>
              {g.rows.map((r) => (
                <tr key={r.slug}>
                  <th scope="row">
                    <Link href={`/annexure/heroes/${r.slug}`}>{r.name}</Link>
                  </th>
                  <td className="num">
                    <b>{r.leadFilms}</b>
                    <span className="reg-u"> lead {r.leadFilms === 1 ? "film" : "films"}</span>
                  </td>
                  <td className="reg-lo">
                    <LeftOut r={r} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
    </div>
  );
}
