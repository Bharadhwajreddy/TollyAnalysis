"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { EASE, motionOK, scrollToEl } from "@/components/home2/util";

/**
 * Show 5 → 10 → all → 5 (or initial → step → all). Growing: the table height animates and the new rows come in staggered.
 * Shrinking: the table folds up towards the button and the page scrolls so the button stays under the finger.
 */
export function useShowMore(total: number, initial = 5, step = 10) {
  const [n, setN] = useState(initial);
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
    const a = w.animate([{ height: `${g.h0}px` }, { height: `${h1}px` }], { duration: Math.min(520, 240 + (h1 - g.h0) / 12), easing: EASE });
    a.onfinish = a.oncancel = () => w.classList.remove("anim");
    [...w.querySelectorAll("tbody tr.r")].slice(g.prev).forEach((tr, i) =>
      tr.animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 320, delay: Math.min(i, 12) * 28, easing: EASE, fill: "backwards" }),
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
    const rows = [...w.querySelectorAll<HTMLElement>("tbody tr.r")];
    let end: Element | undefined = rows[next - 1];
    if (end?.nextElementSibling?.classList.contains("d")) end = end.nextElementSibling;
    const h0 = w.offsetHeight;
    const h1 = end ? end.getBoundingClientRect().bottom - w.getBoundingClientRect().top : h0;
    if (!motionOK()) {
      flushSync(() => setN(next));
      const sec = w.closest("section");
      if (sec && sec.getBoundingClientRect().top < 0) scrollToEl(sec, { smooth: false });
      return;
    }
    const y0 = b.getBoundingClientRect().top;
    w.classList.add("anim");
    const a = w.animate([{ height: `${h0}px` }, { height: `${h1}px` }], { duration: 360, easing: EASE, fill: "forwards" });
    let live = true;
    const hold = () => {
      if (!live) return;
      const dy = b.getBoundingClientRect().top - y0;
      if (Math.abs(dy) > 0.5) window.scrollTo({ top: scrollY + dy, behavior: "instant" });
      requestAnimationFrame(hold);
    };
    requestAnimationFrame(hold);
    a.onfinish = () => {
      live = false;
      flushSync(() => setN(next));
      a.cancel();
      w.classList.remove("anim");
    };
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
