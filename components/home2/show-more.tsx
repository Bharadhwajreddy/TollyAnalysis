"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { DUR, EASE, motionOK } from "@/components/home2/util";

/** How far each list was opened, per page, for this tab: going back to a page finds it as it was left. */
const remembered = new Map<string, number>();
const memKey = (id: string) => `${typeof location === "undefined" ? "" : location.pathname}#${id}`;

/** Tabs and sorts picked on a page, for this tab: back from a hero's page finds the table sorted as it was left. */
const picked = new Map<string, string>();

/**
 * useState for a tab or sort that the back button should bring back. Kept per page and `id` for this browser tab
 * (in memory: a reload or a fresh link starts from the default).
 */
export function useRemembered<K extends string>(id: string, initial: K): [K, (k: K) => void] {
  const [v, setV] = useState<K>(() => (picked.get(memKey(id)) as K | undefined) ?? initial);
  const set = (k: K) => {
    picked.set(memKey(id), k);
    setV(k);
  };
  return [v, set];
}

/**
 * The docked "Back to top" pill: the long list folds and the reader lands on the list's top in one step, and the list
 * settles down into place. (Folding first and then scrolling smoothly showed the footer for a frame and raced up
 * through every section below the list; scrolling smoothly first would cross hundreds of rows.)
 * Keyboard users land on the list's heading.
 */
export function foldBack(sec: HTMLElement, fold: () => void) {
  flushSync(fold);
  sec.scrollIntoView({ block: "start", behavior: "instant" });
  const h = sec.querySelector<HTMLElement>("h2");
  if (h) {
    h.tabIndex = -1;
    h.focus({ preventScroll: true });
  }
  if (!motionOK()) return;
  sec.animate([{ transform: "translateY(-24px)", opacity: 0.5 }, { transform: "none", opacity: 1 }], { duration: DUR.base, easing: EASE });
}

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

  /** Folds the list back to the first few and brings its top into view (the docked "Back to top" pill). */
  const collapse = () => {
    const sec = wrap.current?.closest("section");
    if (!sec) return setN(initial);
    foldBack(sec, () => setN(initial));
  };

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

  return { n, wrap, btn, toggle, label, expanded: n > initial, show: total > initial, collapse, initial, full: n >= total };
}

/**
 * The list's "show more" button. Once the list is open past its first few rows, a "Back to top N" pill docks at
 * the bottom of the screen for as long as the list is in view (CSS position: sticky), so folding it back never
 * means scrolling all the way down first.
 */
export function MoreButton({
  btn,
  show,
  expanded,
  label,
  toggle,
  controls,
  collapse,
  initial,
  full,
}: {
  btn: React.RefObject<HTMLButtonElement | null>;
  show: boolean;
  expanded: boolean;
  label: string;
  toggle: () => void;
  controls?: string;
  collapse?: () => void;
  initial?: number;
  full?: boolean;
}) {
  if (!show) return null;
  const docked = !!collapse && expanded;
  return (
    <>
      {!(docked && full) && (
        <div className="more">
          <button ref={btn} type="button" className="morebtn" aria-expanded={expanded} aria-controls={controls} onClick={toggle}>
            <span className="arr" aria-hidden>
              ▾
            </span>
            <span className="t">{label}</span>
          </button>
        </div>
      )}
      {docked && <BackToTop label={`Back to top ${initial}`} onClick={collapse} controls={controls} />}
    </>
  );
}

/** The docked pill that folds an open list back (see MoreButton). */
export function BackToTop({ label, onClick, controls }: { label: string; onClick: () => void; controls?: string }) {
  return (
    <div className="dock">
      <button type="button" className="dockbtn" aria-controls={controls} onClick={onClick}>
        <span className="arr" aria-hidden>
          ▴
        </span>
        {label}
      </button>
    </div>
  );
}
