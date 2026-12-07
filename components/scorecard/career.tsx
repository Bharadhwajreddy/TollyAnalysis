import { LV, filmTip } from "@/components/home2/util";
import type { HFilm } from "@/lib/home/types";

/**
 * A career, film by film: one bar per film, oldest on the left, taller for a better result and coloured by it
 * (hollow when it is too early to call). Each bar opens its film; hover or tap names it. The year sits under
 * the first film of each year when there is room.
 */
export function CareerBars({ films, label, current }: { films: HFilm[]; label: string; current?: string }) {
  const n = films.length;
  // Label a year only when it starts and there is room since the last label (in bar widths).
  const gap = n <= 12 ? 1 : n <= 24 ? 3 : n <= 40 ? 5 : 7;
  const years = yearLabels(films, gap);
  // Phones have about half the room per bar.
  const yearsM = yearLabels(films, Math.max(2, gap * 2));
  return (
    <div className="cbars" style={{ "--n": n } as React.CSSProperties}>
      <ol className="cb-row" aria-label={label}>
        {films.map((f, i) => {
          const h = LV[f.o] ? 16 + (LV[f.o] as number) * 16.8 : 26;
          const tip = filmTip(f);
          const body = <i style={{ height: `${h}%` }} />;
          return (
            <li key={`${f.t}-${i}`} className={`o-${f.o}${f.s === current ? " cur" : ""}`}>
              {f.s ? (
                <a href={`/film/${f.s}`} data-tip={tip} data-tip-go="" aria-label={tip}>
                  {body}
                </a>
              ) : (
                <span data-tip={tip} aria-label={tip} role="img">
                  {body}
                </span>
              )}
            </li>
          );
        })}
      </ol>
      <div className="cb-ax" aria-hidden>
        {years.map((y, i) => (
          <span key={i} className={yearsM[i] ? "m" : undefined}>
            {y ?? ""}
          </span>
        ))}
      </div>
    </div>
  );
}

/** The year to print under each bar: the first film of a year, when it is at least `gap` bars from the last label. */
function yearLabels(films: HFilm[], gap: number): (number | null)[] {
  const out: (number | null)[] = [];
  let last = -99;
  for (let i = 0; i < films.length; i++) {
    const show = (i === 0 || films[i].y !== films[i - 1].y) && i - last >= gap;
    if (show) last = i;
    out.push(show ? films[i].y : null);
  }
  return out;
}
