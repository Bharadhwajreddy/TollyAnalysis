"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import { Face } from "@/components/home2/leaderboard";
import { tweenText } from "@/components/home2/util";
import type { HHero, PartKey } from "@/lib/home/types";

const FAC: [PartKey, string][] = [
  ["audience", "Audience"],
  ["boxoffice", "Box office"],
  ["recent", "Recent form"],
  ["fame", "Fame"],
  ["career", "Career"],
];
const nb = (t: string | null) => (t ?? "no data").replace(/ (cr|films|years|followers)\b/g, " $1").replace(/ · /g, " · ");

/** Head to head: built once and updated in place, so bars and numbers move and the photo swaps when a hero changes. */
export function Duel({ heroes }: { heroes: HHero[] }) {
  const [a, setA] = useState(heroes[0].s);
  const [b, setB] = useState(heroes[1].s);
  const [spin, setSpin] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const prev = useRef<{ a: string; b: string; vals: string[] } | null>(null);
  const by = new Map(heroes.map((h) => [h.s, h]));
  const A = by.get(a)!;
  const B = by.get(b)!;
  const rows = FAC.map(([k, l]) => ({ k, l, a: A.parts[k], b: B.parts[k], fa: A.facts[k], fb: B.facts[k] }));
  const wa = rows.filter((r) => r.a != null && r.b != null && r.a > r.b).length;
  const wb = rows.filter((r) => r.a != null && r.b != null && r.b > r.a).length;

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const nums = [...el.querySelectorAll<HTMLElement>("[data-tw]")];
    const p = prev.current;
    if (p) {
      nums.forEach((n, i) => tweenText(n, n.textContent ?? "", p.vals[i], 480));
      el.querySelectorAll<HTMLElement>(".side").forEach((s, i) => {
        if ((i === 0 ? p.a : p.b) === (i === 0 ? a : b)) return;
        s.classList.remove("swap");
        void s.offsetWidth;
        s.classList.add("swap");
      });
    }
    prev.current = { a, b, vals: nums.map((n) => n.dataset.tw ?? "") };
  }, [a, b]);

  const shuffle = () => {
    const i = Math.floor(Math.random() * heroes.length);
    let j = Math.floor(Math.random() * (heroes.length - 1));
    if (j >= i) j++;
    setA(heroes[i].s);
    setB(heroes[j].s);
    setSpin((s) => !s);
  };

  const side = (H: HHero, w: number, r: boolean) => (
    <div className={`side${r ? " r" : ""}`}>
      <Face h={H} />
      <div style={{ minWidth: 0 }}>
        <b>
          <Link href={`/hero/${H.s}`}>{H.n}</Link>
        </b>
        <strong data-tw={H.idx.toFixed(1)}>{H.idx.toFixed(1)}</strong>
        <span className="w">
          #{H.rank} · wins {w}
        </span>
      </div>
    </div>
  );

  return (
    <section className="card sec" id="duel" aria-labelledby="duel-h">
      <div className="h2h" ref={root}>
        <span className="kicker">Head to head</span>
        <h2 id="duel-h" className="disp">
          Settle the debate
        </h2>
        <p>Your hero or his? Pick any two and see who wins on each part of the Tolly Index. Then send it to the group chat.</p>
        <div className="picks">
          <span className="pick a">
            <span className="pdt" />
            <select aria-label="First hero" value={a} onChange={(e) => setA(e.target.value)}>
              {heroes.map((h) => (
                <option key={h.s} value={h.s}>
                  {h.rank}. {h.n}
                </option>
              ))}
            </select>
          </span>
          <span className="vs" aria-hidden>
            vs
          </span>
          <span className="pick b">
            <span className="pdt" />
            <select aria-label="Second hero" value={b} onChange={(e) => setB(e.target.value)}>
              {heroes.map((h) => (
                <option key={h.s} value={h.s}>
                  {h.rank}. {h.n}
                </option>
              ))}
            </select>
          </span>
        </div>
        <div className="tools">
          <button type="button" className={`shuffle${spin ? " spin" : ""}`} onClick={shuffle}>
            <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M3 6h3.5c4 0 5 8 9 8H17M3 14h3.5c1.6 0 2.7-1.3 3.6-3M13 6h4M15 4l2 2-2 2M15 12l2 2-2 2" />
            </svg>
            Surprise me
          </button>
        </div>
        <div className="sides">
          {side(A, wa, false)}
          {side(B, wb, true)}
        </div>
        <ul className="facs" aria-label={`${A.n} against ${B.n}, factor by factor`}>
          {rows.map((r) => {
            const lead = r.a != null && r.b != null ? Math.sign(r.a - r.b) : 0;
            const va = r.a?.toFixed(1) ?? "—";
            const vb = r.b?.toFixed(1) ?? "—";
            return (
              <li className="fac" key={r.k}>
                <div className="row1">
                  <span className={lead > 0 ? "lead" : undefined} data-tw={va}>
                    {va}
                  </span>
                  <span className="lb">{r.l}</span>
                  <span className={lead < 0 ? "lead" : undefined} data-tw={vb}>
                    {vb}
                  </span>
                </div>
                <div className="bf" aria-hidden>
                  <span>
                    <i style={{ "--w": `${r.a ?? 0}%`, background: lead > 0 ? "var(--side-a)" : "var(--side-b)" } as React.CSSProperties} />
                  </span>
                  <span>
                    <i style={{ "--w": `${r.b ?? 0}%`, background: lead < 0 ? "var(--side-a)" : "var(--side-b)" } as React.CSSProperties} />
                  </span>
                </div>
                <div className="facts">
                  <span>{nb(r.fa)}</span>
                  <span style={{ textAlign: "right" }}>{nb(r.fb)}</span>
                </div>
              </li>
            );
          })}
        </ul>
        <Link className="cmp" href={`/compare?heroes=${a},${b}`}>
          Compare every number →
        </Link>
      </div>
    </section>
  );
}
