"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Face } from "@/components/home2/leaderboard";
import { DUR, tweenText } from "@/components/home2/util";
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
  const [toast, setToast] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const picked = useRef(false);
  const prev = useRef<{ a: string; b: string; vals: string[] } | null>(null);
  const by = new Map(heroes.map((h) => [h.s, h]));
  const A = by.get(a)!;
  const B = by.get(b)!;
  const rows = FAC.map(([k, l]) => ({ k, l, a: A.parts[k], b: B.parts[k], fa: A.facts[k], fb: B.facts[k] }));
  const wa = rows.filter((r) => r.a != null && r.b != null && r.a > r.b).length;
  const wb = rows.filter((r) => r.a != null && r.b != null && r.b > r.a).length;

  /* A shared link (/?duel=a,b#duel) opens on that pair. */
  useEffect(() => {
    const q = new URLSearchParams(location.search).get("duel")?.split(",") ?? [];
    const ok = (s: string | undefined) => !!s && heroes.some((h) => h.s === s);
    if (ok(q[0]) && ok(q[1]) && q[0] !== q[1]) {
      // Syncing from the URL once after hydration (the server page is the same for every link).
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setA(q[0]);
      setB(q[1]);
    }
  }, [heroes]);
  /* Once you pick, the address bar holds the pair too, so copying it from the browser works as well. */
  useEffect(() => {
    if (!picked.current) return;
    const u = new URL(location.href);
    u.searchParams.delete("duel");
    const rest = u.searchParams.toString();
    // Slugs are [a-z0-9-], so the pair needs no escaping: keep the comma readable (?duel=nani,prabhas).
    history.replaceState(history.state, "", `${u.pathname}?${rest ? `${rest}&` : ""}duel=${a},${b}${u.hash}`);
  }, [a, b]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2400);
    return () => clearTimeout(t);
  }, [toast]);

  const shareUrl = () => `${location.origin}/?duel=${a},${b}#duel`;
  const share = async () => {
    const url = shareUrl();
    const text = `${A.n} or ${B.n}? ${A.n} ${A.idx.toFixed(1)}, ${B.n} ${B.idx.toFixed(1)} on the Tolly Index.`;
    if (typeof navigator.share === "function" && window.matchMedia("(hover: none), (pointer: coarse)").matches) {
      try {
        await navigator.share({ title: `${A.n} vs ${B.n}`, text, url });
        return;
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setToast("Link copied. Paste it in the group chat.");
    } catch {
      setToast(url);
    }
  };
  const pickA = (s: string) => {
    picked.current = true;
    setA(s);
  };
  const pickB = (s: string) => {
    picked.current = true;
    setB(s);
  };

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const nums = [...el.querySelectorAll<HTMLElement>("[data-tw]")];
    const p = prev.current;
    if (p) {
      // Count to React's value (data-tw), not the element's text: a quick second pick can land while the first
      // count is still running, and its half-way number must never become the new target.
      nums.forEach((n, i) => tweenText(n, n.dataset.tw ?? n.textContent ?? "", p.vals[i], DUR.slow));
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
    picked.current = true;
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
          Settle it, once and for all
        </h2>
        <p>Every group chat has this fight once a week. Pick any two heroes, see who takes each part of the Tolly Index, then forward it to the friend who won&rsquo;t stop arguing.</p>
        <div className="picks">
          <span className="pick a">
            <span className="pdt" />
            <select aria-label="First hero" value={a} onChange={(e) => pickA(e.target.value)}>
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
            <select aria-label="Second hero" value={b} onChange={(e) => pickB(e.target.value)}>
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
          <button type="button" className="shuffle sharebtn" onClick={share}>
            <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M10 12.5V3M6.5 6.5 10 3l3.5 3.5M4 10.5v5a1.5 1.5 0 0 0 1.5 1.5h9a1.5 1.5 0 0 0 1.5-1.5v-5" />
            </svg>
            Share this
          </button>
          <span className={`toast${toast ? " on" : ""}`} role="status" aria-live="polite">
            {toast}
          </span>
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
                {/* Each hero keeps his own colour on every row; the row's winner is marked by weight and a crown. */}
                <div className="row1">
                  <span className={`va${lead > 0 ? " lead" : ""}`}>
                    <span data-tw={va}>{va}</span>
                    {lead > 0 && <span className="sr"> ({A.n} wins)</span>}
                  </span>
                  <span className="lb">{r.l}</span>
                  <span className={`vb${lead < 0 ? " lead" : ""}`}>
                    <span data-tw={vb}>{vb}</span>
                    {lead < 0 && <span className="sr"> ({B.n} wins)</span>}
                  </span>
                </div>
                <div className="bf" aria-hidden>
                  <span>
                    <i className="ba" style={{ "--w": `${r.a ?? 0}%` } as React.CSSProperties} />
                  </span>
                  <span>
                    <i className="bb" style={{ "--w": `${r.b ?? 0}%` } as React.CSSProperties} />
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
