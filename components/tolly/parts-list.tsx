import type { CSSProperties } from "react";
import { PART_MISSING, PART_QUESTION, type GroupKey, type HeroPart } from "./tolly-parts";

export const ord = (n: number) => {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] ?? s[v] ?? s[0]}`;
};

/**
 * The five Tolly Index parts as bars: value out of 100, where he sits among the ranked heroes, and the plain
 * numbers behind each. `basis` adds what each part was worked out from (the annexure's evidence line).
 */
export function PartsList({ parts, basis }: { parts: HeroPart[]; basis?: Partial<Record<GroupKey, string>> }) {
  return (
    <ul className="pparts">
      {parts.map((p) => (
        <li key={p.k}>
          <div className="pp-top">
            <span className="pp-l">
              <b>{p.label}</b>
              <small>{PART_QUESTION[p.k]}</small>
            </span>
            <span className="pp-v">
              <strong>{p.v == null ? "—" : p.v.toFixed(1)}</strong>
              {p.rank && (
                <small>
                  {ord(p.rank)} of {p.of}
                </small>
              )}
              {p.rank && p.missing > 0 ? (
                <small className="pp-why">
                  {p.missing} {p.missing === 1 ? "hero has" : "heroes have"} no {PART_MISSING[p.k]}
                </small>
              ) : null}
            </span>
          </div>
          <span className="track pp-t">
            <i style={{ "--w": `${p.v ?? 0}%` } as CSSProperties} />
          </span>
          {p.facts.length > 0 && (
            <p className="pp-f">
              {p.facts.map((f) => (
                <span key={f}>{f}</span>
              ))}
            </p>
          )}
          {basis?.[p.k] ? (
            <p className="pp-b">
              <span>Worked out from</span> {basis[p.k]}
            </p>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
