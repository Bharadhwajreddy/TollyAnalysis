"use client";

/* eslint-disable @next/next/no-img-element -- small local portraits */
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { Swap } from "@/components/home2/swap";
import { Ticket } from "@/components/home2/tickets";
import { EASE, OUT, initials, motionOK, pct } from "@/components/home2/util";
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
 * below opens their films. On phones the matrix becomes a list: each director with only the heroes he has
 * worked with, and the picked pair's films open right under his row.
 */
export function PairingsGrid({ dirs, heroes, cells, max }: { dirs: PMPerson[]; heroes: PMPerson[]; cells: PMCell[]; max: number }) {
  const at = new Map(cells.map((c) => [`${c.d}|${c.h}`, c]));
  const first = [...cells].sort((a, b) => b.n - a.n || b.hits - a.hits)[0];
  const firstKey = first ? `${first.d}|${first.h}` : "";
  const [sel, setSel] = useState<{ d: number; h: number } | null>(first ? { d: first.d, h: first.h } : null);
  const [dir, setDir] = useState(1);
  const hoverT = useRef<ReturnType<typeof setTimeout> | null>(null);
  const grid = useRef<HTMLTableElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLOListElement>(null);
  /** Phone list: the chip that was tapped and where it sat, so it stays under the finger. */
  const pin = useRef<{ key: string; y: number } | null>(null);
  const [more, setMore] = useState(false);
  /** Per director row, how many of his pairings sit scrolled out of view to the left and to the right. */
  const [edge, setEdge] = useState<{ l: number[]; r: number[] }>({ l: [], r: [] });
  const cur = sel ? at.get(`${sel.d}|${sel.h}`) : undefined;

  /* Tablets: the matrix scrolls sideways. Start with the picked pair in view, and say that there is more. */
  useEffect(() => {
    const w = wrap.current;
    if (!w) return;
    const check = () => {
      setMore(w.scrollWidth > w.clientWidth + 8 && w.scrollWidth - w.clientWidth - w.scrollLeft > 8);
      // A row whose heroes are all off to one side would look empty: count what is hidden on each side.
      const th = w.querySelector<HTMLElement>("tbody th")?.offsetWidth ?? 0;
      // The sticky count column (64px, see .pm-rest) shows only while the matrix scrolls.
      const rest = w.scrollWidth > w.clientWidth + 1 ? 64 : 0;
      const from = w.scrollLeft + th;
      const to = w.scrollLeft + w.clientWidth - rest;
      const l: number[] = [];
      const r: number[] = [];
      w.querySelectorAll<HTMLTableRowElement>("tbody tr").forEach((tr) => {
        let a = 0;
        let b = 0;
        tr.querySelectorAll<HTMLElement>("button.pm-c").forEach((btn) => {
          const td = btn.closest("td") as HTMLElement;
          const mid = td.offsetLeft + td.offsetWidth / 2;
          if (mid < from) a++;
          else if (mid > to) b++;
        });
        l.push(a);
        r.push(b);
      });
      setEdge((p) => (p.l.join() === l.join() && p.r.join() === r.join() ? p : { l, r }));
    };
    const b = firstKey ? w.querySelector<HTMLElement>(`button[data-c="${firstKey}"]`) : null;
    if (b && w.scrollWidth > w.clientWidth) {
      // Centre the picked cell in the part of the matrix not covered by the sticky director column.
      const th = w.querySelector<HTMLElement>("tbody th")?.offsetWidth ?? 0;
      const td = b.closest("td") as HTMLElement;
      w.scrollLeft = Math.max(0, td.offsetLeft + td.offsetWidth / 2 - th - (w.clientWidth - th) / 2);
    }
    check();
    w.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => {
      w.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
    };
  }, [firstKey]);

  /* Phone list: keep the tapped chip where it was (a card closing above it would pull it up), then open the card. */
  useLayoutEffect(() => {
    const p = pin.current;
    const l = list.current;
    if (!p || !l) return;
    pin.current = null;
    const b = l.querySelector<HTMLElement>(`button[data-m="${p.key}"]`);
    if (b) {
      const dy = b.getBoundingClientRect().top - p.y;
      if (Math.abs(dy) > 1) window.scrollBy({ top: dy, behavior: "instant" });
    }
    const card = l.querySelector<HTMLElement>(".pmm-card");
    if (card && motionOK()) card.animate([{ opacity: 0, transform: "translateY(-6px)" }, { opacity: 1, transform: "none" }], { duration: 280, easing: EASE });
  }, [sel]);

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
      <div className={`pm-wrap tblwrap${more ? " more" : ""}`} ref={wrap}>
        <table className="pm" role="grid" ref={grid} aria-label="Films made by each director and hero together" data-rest={edge.r.some(Boolean) ? "" : undefined}>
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
              <th className="pm-rest" aria-hidden>
                <small>more</small>
              </th>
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
                  {edge.l[di] ? (
                    <span className="pm-lh" aria-hidden>
                      ← {edge.l[di]}
                    </span>
                  ) : null}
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
                <td className="pm-rest" aria-hidden>
                  {edge.r[di] ? <span>{edge.r[di]} →</span> : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="pm-more" aria-hidden data-on={more ? "" : undefined}>
        Swipe for more heroes →
      </p>

      <ol className="pmm" ref={list} aria-label="Directors and the heroes they have made films with">
        {dirs.map((d, di) => {
          const mine = cells.filter((c) => c.d === di).sort((a, b) => b.n - a.n || b.hits - a.hits);
          if (!mine.length) return null;
          const on = sel?.d === di;
          const total = mine.reduce((s, c) => s + c.n, 0);
          return (
            <li key={d.s} className={`pmm-d${on ? " on" : ""}`}>
              <div className="pmm-h">
                {d.img ? <img src={d.img} alt="" width={36} height={36} loading="lazy" /> : <span className="mono">{initials(d.n)}</span>}
                <span className="pmm-dn">
                  <Link href={`/director/${d.s}`}>{d.n}</Link>
                  <small>
                    {plural(total, "film")} with {mine.length} of these heroes
                  </small>
                </span>
              </div>
              <div className="pmm-hs" role="group" aria-label={`Heroes ${d.n} has worked with`}>
                {mine.map((c) => {
                  const h = heroes[c.h];
                  const share = c.judged ? c.hits / c.judged : null;
                  const me = on && sel?.h === c.h;
                  return (
                    <button
                      key={h.s}
                      type="button"
                      className={`pmm-c${me ? " on" : ""}`}
                      data-m={`${di}|${c.h}`}
                      aria-pressed={me}
                      aria-label={`${d.n} and ${h.n}: ${pairLine(c)}`}
                      onClick={(e) => {
                        if (me) return;
                        pin.current = { key: `${di}|${c.h}`, y: e.currentTarget.getBoundingClientRect().top };
                        setSel({ d: di, h: c.h });
                      }}
                    >
                      <span className={`pmm-ring${share === null ? " none" : ""}`} style={{ "--p": share ?? 0 } as React.CSSProperties} aria-hidden>
                        {h.img ? <img src={h.img} alt="" width={30} height={30} loading="lazy" /> : <span className="mono rd">{initials(h.n)}</span>}
                      </span>
                      <span className="pmm-hn">{h.n}</span>
                      <b>{c.n}</b>
                    </button>
                  );
                })}
              </div>
              {on && cur && sel ? (
                <div className="pmm-card" aria-live="polite">
                  <PairCard d={dirs[sel.d]} h={heroes[sel.h]} c={cur} />
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>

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
