"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { DUR, EASE, motionOK } from "@/components/home2/util";

/** How far each list was opened, per page, for this tab: going back to a page finds it as it was left. */
const remembered = new Map<string, number>();
const memKey = (id: string) => `${typeof location === "undefined" ? "" : location.pathname}#${id}`;

/**
 * Show 5 → 10 → all → 5 (or initial → step → all).
 * Growing: the table height animates and the new rows come in staggered.
 * Shrinking: the rows go at once and the page moves by the same amount in one step, so the button stays under the
 * finger and the rows above it stay on screen (no empty frame, no counter-scrolling).
 * `id` (optional) remembers the choice for the back button.
 */
export function useShowMore(total: number, initial = 5, step = 10, id?: string) {
  const [n, setNState] = useState(() => (id ? Math.min(total, remembered.get(memKey(id)) ?? initial) : initial));
  const setN = (v: number) => {
    if (id) remembered.set(memKey(id), v);
    setNState(v);
  };
  const wrap = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const grow = useRef<{ h0: number; prev: number } | null>(null);

  useLayoutEffect(() => {
    const g = grow.current;
    const w = wrap.current;
    grow.current = null;
    if (!g || !w || !motionOK()) return;
    const h1 = w.offsetHeight;
    w.classList.add("anim");
    const a = w.animate([{ height: `${g.h0}px` }, { height: `${h1}px` }], { duration: Math.min(DUR.slow, DUR.base + (h1 - g.h0) / 12), easing: EASE });
    a.onfinish = a.oncancel = () => w.classList.remove("anim");
    [...w.querySelectorAll("tbody tr.r")].slice(g.prev).forEach((tr, i) =>
      tr.animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: DUR.base, delay: Math.min(i, 12) * 20, easing: EASE, fill: "backwards" }),
    );
  }, [n]);

  const next = n >= total ? initial : n === initial ? Math.min(step, total) : total;
  const label = n >= total ? "Show fewer" : n === initial ? `Show the top ${Math.min(step, total)}` : `Show all ${total}`;

  const toggle = () => {
    const w = wrap.current;
    const b = btn.current;
    if (!w || !b) return setN(next);
    if (next > n) {
      grow.current = { h0: w.offsetHeight, prev: n };
      setN(next);
      return;
    }
    // Shrink: one commit, one scroll correction.
    const y0 = b.getBoundingClientRect().top;
    flushSync(() => setN(next));
    const dy = b.getBoundingClientRect().top - y0;
    if (Math.abs(dy) > 0.5) window.scrollTo({ top: scrollY + dy, behavior: "instant" });
    if (!motionOK()) return;
    // The rows that stay settle down into place.
    w.querySelector("tbody")?.animate([{ transform: "translateY(-10px)", opacity: 0.6 }, { transform: "none", opacity: 1 }], { duration: DUR.base, easing: EASE });
  };

  return { n, wrap, btn, toggle, label, expanded: n > initial, show: total > initial };
}

export function MoreButton({ btn, show, expanded, label, toggle, controls }: { btn: React.RefObject<HTMLButtonElement | null>; show: boolean; expanded: boolean; label: string; toggle: () => void; controls?: string }) {
  if (!show) return null;
  return (
    <div className="more">
      <button ref={btn} type="button" className="morebtn" aria-expanded={expanded} aria-controls={controls} onClick={toggle}>
        <span className="arr" aria-hidden>
          ▾
        </span>
        <span className="t">{label}</span>
      </button>
    </div>
  );
}
