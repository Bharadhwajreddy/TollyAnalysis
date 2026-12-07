import type { YearCount } from "@/lib/releases";

/**
 * Releases per year: one stacked column per year (in theatres, direct to OTT, dubbed into Telugu). Each column
 * opens its year below; hover or tap names it (a second tap opens it). The picked year is drawn in the accent.
 */
export function YearChart({ data, selected, hrefFor, notes, asOf }: { data: YearCount[]; selected: number; hrefFor: (y: number) => string; notes: Record<number, string>; asOf: string }) {
  const max = Math.max(...data.map((d) => d.total));
  const top = Math.ceil(max / 50) * 50;
  const ticks = [0, top / 2, top];
  const first = data[0].year;
  const last = data[data.length - 1].year;
  return (
    <figure className="yc" aria-label={`Telugu releases per year, ${first} to ${last}`}>
      <div className="yc-plot">
        {ticks.map((t) => (
          <span key={t} className="yc-gl" style={{ bottom: `${(t / top) * 100}%` }}>
            <em>{t}</em>
          </span>
        ))}
        <ol className="yc-cols">
          {data.map((d) => {
            const tip = `${d.year}${d.partial ? ` (to ${asOf})` : ""}: ${d.total} releases · ${d.theatrical} in theatres · ${d.ott} direct to OTT · ${d.dubbed} dubbed`;
            const on = d.year === selected;
            return (
              <li key={d.year} className={`${on ? "on" : ""}${d.partial ? " partial" : ""}`}>
                <a href={hrefFor(d.year)} data-tip={tip} data-tip-go="" aria-label={tip} aria-current={on ? "true" : undefined}>
                  <span className="yc-stack" style={{ height: `${(d.total / top) * 100}%` }}>
                    {on || notes[d.year] ? <b className="yc-n">{notes[d.year] && !on ? notes[d.year] : d.total}</b> : null}
                    <i className="k-d" style={{ flexGrow: d.dubbed }} />
                    <i className="k-o" style={{ flexGrow: d.ott }} />
                    <i className="k-t" style={{ flexGrow: d.theatrical }} />
                  </span>
                </a>
              </li>
            );
          })}
        </ol>
      </div>
      <div className="yc-ax" aria-hidden>
        {data.map((d) => (
          <span key={d.year} className={`${d.year % 2 === 0 ? "e2" : ""}${d.year % 5 === 0 || (d.year === last && last % 5 > 1) ? " e5" : ""}`}>
            {String(d.year).slice(2) === "00" || d.year === first || d.year === last || d.year % 5 === 0 ? d.year : `’${String(d.year).slice(2)}`}
          </span>
        ))}
      </div>
      <figcaption className="key yc-key">
        <span>
          <i className="sw k-t" /> Telugu, in theatres
        </span>
        <span>
          <i className="sw k-o" /> Telugu, direct to OTT
        </span>
        <span>
          <i className="sw k-d" /> Dubbed into Telugu
        </span>
      </figcaption>
    </figure>
  );
}
