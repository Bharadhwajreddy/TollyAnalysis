import { LV, filmTip } from "@/components/home2/util";
import type { HFilm } from "@/lib/home/types";

export const barHeight = (f: Pick<HFilm, "o">) => (LV[f.o] ? 14 + (LV[f.o] as number) * 17 : 24);
const LEVELS: [number, string][] = [
  [5, "Blockbuster"],
  [4, "Hit"],
  [3, "Average"],
  [2, "Flop"],
  [1, "Disaster"],
];

/**
 * A career, one bar per film (oldest on the left, taller = better result, hollow = too early to call),
 * with the result levels drawn as labelled gridlines. Each bar names its film on hover or tap.
 */
export function Innings({ films, name, axis = true, levels = true, className = "" }: { films: HFilm[]; name: string; axis?: boolean; levels?: boolean; className?: string }) {
  if (!films.length) return <p className="hint">No films as lead yet. Watch this space.</p>;
  return (
    <div className={`innw${levels ? " lv" : ""} ${className}`}>
      {levels && (
        <div className="inngl" aria-hidden>
          {LEVELS.map(([lv, l]) => (
            <span key={lv} style={{ bottom: `${14 + lv * 17}%` }}>
              <em>{l}</em>
            </span>
          ))}
        </div>
      )}
      <div className="inn" role="img" aria-label={`${name}: ${films.length} films, oldest first. ${films.map((f) => `${f.t} ${f.y}`).slice(-3).join(", ")} are the latest.`}>
        {films.map((f, i) => (
          <i key={i} className={`o-${f.o}`} style={{ height: `${barHeight(f)}%` }} data-tip={filmTip(f)} />
        ))}
      </div>
      {axis && (
        <div className="innax">
          <span>{films[0].y}</span>
          <span>{films.length} films as lead</span>
          <span>{films[films.length - 1].y}</span>
        </div>
      )}
    </div>
  );
}
