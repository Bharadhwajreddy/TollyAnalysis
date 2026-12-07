"use client";

/* eslint-disable @next/next/no-img-element -- small local portraits */
import Link from "next/link";
import { useRef, useState, type KeyboardEvent } from "react";
import { Swap } from "@/components/home2/swap";
import { Ticket } from "@/components/home2/tickets";
import { OUT, initials, pct } from "@/components/home2/util";
import { pairLine } from "@/lib/pair-line";
import type { PairFilm } from "@/lib/pairings";

export interface PMPerson {
  s: string;
  n: string;
  img: string | null;
}
export interface PMCell {
  d: number;
  h: number;
  n: number;
  hits: number;
  judged: number;
  films: PairFilm[];
}

const plural = (n: number, w: string) => `${n} ${n === 1 ? w : `${w}s`}`;

/**
 * Director × hero: one row per director, one column per hero. The number is how many films they made
 * together; the ring fills with the share that were hits. Hover (or tap) a circle for the tickets; the card
 * below opens their films.
 */
export function PairingsGrid({ dirs, heroes, cells, max }: { dirs: PMPerson[]; heroes: PMPerson[]; cells: PMCell[]; max: number }) {
  const at = new Map(cells.map((c) => [`${c.d}|${c.h}`, c]));
  const first = [...cells].sort((a, b) => b.n - a.n || b.hits - a.hits)[0];
  const [sel, setSel] = useState<{ d: number; h: number } | null>(first ? { d: first.d, h: first.h } : null);
  const [dir, setDir] = useState(1);
  const hoverT = useRef<ReturnType<typeof setTimeout> | null>(null);
  const grid = useRef<HTMLTableElement>(null);
  const cur = sel ? at.get(`${sel.d}|${sel.h}`) : undefined;

  const pick = (d: number, h: number) => {
    if (sel && sel.d === d && sel.h === h) return;
    setDir(!sel || d * 100 + h > sel.d * 100 + sel.h ? 1 : -1);
    setSel({ d, h });
  };
  const onKey = (e: KeyboardEvent, d: number, h: number) => {
    const mv: Record<string, [number, number]> = { ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowDown: [1, 0], ArrowUp: [-1, 0] };
    const m = mv[e.key];
    if (!m) return;
    e.preventDefault();
    // Step to the next filled cell in that direction.
    let nd = d;
    let nh = h;
    for (let i = 0; i < 20; i++) {
      nd += m[0];
      nh += m[1];
      if (nd < 0 || nh < 0 || nd >= dirs.length || nh >= heroes.length) return;
      if (at.has(`${nd}|${nh}`)) break;
    }
    if (!at.has(`${nd}|${nh}`)) return;
    pick(nd, nh);
    grid.current?.querySelector<HTMLButtonElement>(`button[data-c="${nd}|${nh}"]`)?.focus();
  };

  return (
    <>
      <div className="pm-wrap tblwrap">
        <table className="pm" role="grid" ref={grid} aria-label="Films made by each director and hero together">
          <thead>
            <tr>
              <th className="pm-corner" scope="col">
                <span className="sr">Director</span>
                <span aria-hidden>Director ↓ · Hero →</span>
              </th>
              {heroes.map((h, i) => (
                <th key={h.s} scope="col" className={sel?.h === i ? "on" : undefined}>
                  <Link href={`/hero/${h.s}`} data-tip={h.n} aria-label={h.n}>
                    {h.img ? <img src={h.img} alt="" width={34} height={34} loading="lazy" /> : <span className="mono rd">{initials(h.n)}</span>}
                    <span className="pm-hn" aria-hidden>
                      {h.n}
                    </span>
                  </Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {dirs.map((d, di) => (
              <tr key={d.s} className={sel?.d === di ? "on" : undefined}>
                <th scope="row">
                  <Link href={`/director/${d.s}`} className="pm-dn">
                    {d.img ? <img src={d.img} alt="" width={30} height={30} loading="lazy" /> : <span className="mono">{initials(d.n)}</span>}
                    <span>{d.n}</span>
                  </Link>
                </th>
                {heroes.map((h, hi) => {
                  const c = at.get(`${di}|${hi}`);
                  if (!c) return <td key={h.s} role="gridcell" aria-label={`${d.n} × ${h.n}: no films together`} />;
                  const share = c.judged ? c.hits / c.judged : null;
                  const on = sel?.d === di && sel?.h === hi;
                  const label = `${d.n} × ${h.n}: ${pairLine(c)}`;
                  return (
                    <td key={h.s} role="gridcell">
                      <button
                        type="button"
                        className={`pm-c${share === null ? " none" : ""}${on ? " on" : ""}`}
                        data-c={`${di}|${hi}`}
                        aria-label={label}
                        aria-pressed={on}
                        tabIndex={on || (!sel && c === first) ? 0 : -1}
                        data-tip={label}
                        data-tip-l5={c.films.map((f) => f.o).join(",")}
                        style={{ "--p": share ?? 0, "--s": `${Math.round(24 + 16 * Math.sqrt(c.n / max))}px` } as React.CSSProperties}
                        onPointerEnter={(e) => {
                          if (e.pointerType !== "mouse") return;
                          if (hoverT.current) clearTimeout(hoverT.current);
                          hoverT.current = setTimeout(() => pick(di, hi), 90);
                        }}
                        onPointerLeave={() => hoverT.current && clearTimeout(hoverT.current)}
                        onPointerUp={() => pick(di, hi)}
                        onFocus={() => pick(di, hi)}
                        onKeyDown={(e) => onKey(e, di, hi)}
                      >
                        {c.n}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="pm-key">
        <span>
          <i className="pm-c demo" style={{ "--p": 0.75, "--s": "26px" } as React.CSSProperties} aria-hidden>
            4
          </i>
          Number: films together. Ring: the share that were hits.
        </span>
        <span>
          <i className="pm-c demo none" style={{ "--p": 0, "--s": "26px" } as React.CSSProperties} aria-hidden>
            1
          </i>
          Dashed: no result yet
        </span>
      </div>
      {cur && sel ? (
        <div className="pm-pick" aria-live="polite">
          <Swap k={`${sel.d}|${sel.h}`} dir={dir} axis="y" dist={10} duration={260}>
            <PairCard d={dirs[sel.d]} h={heroes[sel.h]} c={cur} />
          </Swap>
        </div>
      ) : null}
    </>
  );
}

function PairCard({ d, h, c }: { d: PMPerson; h: PMPerson; c: PMCell }) {
  return (
    <div className="pm-card">
      <div className="pm-faces" aria-hidden>
        {d.img ? <img className="sq" src={d.img} alt="" width={48} height={48} /> : <span className="mono">{initials(d.n)}</span>}
        {h.img ? <img src={h.img} alt="" width={48} height={48} /> : <span className="mono rd">{initials(h.n)}</span>}
      </div>
      <div className="pm-txt">
        <b>
          <Link href={`/director/${d.s}`}>{d.n}</Link> and <Link href={`/hero/${h.s}`}>{h.n}</Link>
        </b>
        <span>
          {plural(c.n, "film")} together{c.judged ? ` · ${c.hits} of ${c.judged} hits (${pct(c.hits / c.judged)})` : " · no result yet"}
        </span>
      </div>
      <ul className="pm-films">
        {[...c.films].reverse().map((f) => (
          <li key={`${f.s}-${f.y}`}>
            <Ticket o={f.o} />
            <Link href={`/film/${f.s}`}>{f.t}</Link>
            <small>
              {f.y} · {OUT[f.o][1]}
            </small>
          </li>
        ))}
      </ul>
    </div>
  );
}
