"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { DUR, EASE, motionOK } from "@/components/home2/util";

/** The x offset (px) a layer was dragged to by a finger, from its inline transform. */
const dragged = (el: HTMLElement) => {
  const m = /translateX\((-?[\d.]+)px\)/.exec(el.style.transform);
  return m ? parseFloat(m[1]) : 0;
};

/**
 * Swaps its content when `k` changes, never showing two layers' text on top of each other.
 * - axis "x": the layers sit side by side and slide the full width of the stage (old out one way, new in from the
 *   other), both opaque, clipped by the stage. A layer a finger has dragged (inline translateX) carries on from there.
 * - axis "y": the old layer fades out in the first 40% of the time and the new one fades in (rising a little) after.
 * The stage animates to the new height. The leaving layer keeps its state (same React key) until it is gone.
 */
export function Swap({ k, dir, axis = "x", dist = 14, duration = DUR.base, className = "", children }: { k: string; dir: number; axis?: "x" | "y"; dist?: number; duration?: number; className?: string; children: ReactNode }) {
  const [items, setItems] = useState<{ k: string; node: ReactNode; leaving: boolean }[]>(() => [{ k, node: children, leaving: false }]);
  const [cur, setCur] = useState(k);
  const [move, setMove] = useState({ dir, axis, dist, duration });
  const stage = useRef<HTMLDivElement>(null);
  const lastH = useRef<number | null>(null);

  if (k !== cur) {
    // A new key: everything else leaves (derived state, set during render). A leaving layer keeps the
    // element it last had, so its component keeps its state while it animates out.
    setCur(k);
    setMove({ dir, axis, dist, duration });
    setItems((list) => [...list.filter((i) => i.k !== k).map((i) => ({ ...i, leaving: true })), { k, node: children, leaving: false }]);
  }

  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const h1 = el.offsetHeight;
    const h0 = lastH.current;
    lastH.current = h1;
    const layers = [...el.children] as HTMLElement[];
    const incoming = layers.find((l) => l.dataset.k === cur && !l.classList.contains("leaving"));
    const leaving = layers.filter((l) => l.classList.contains("leaving") && !l.dataset.anim);
    if (!leaving.length) return;
    const done = (key: string) => setItems((list) => list.filter((i) => !(i.k === key && i.leaving)));
    if (!motionOK()) {
      leaving.forEach((l) => done(l.dataset.k!));
      return;
    }
    const { dir: d, duration: dur } = move;
    if (move.axis === "x") {
      const W = el.clientWidth;
      leaving.forEach((l) => {
        l.dataset.anim = "1";
        const from = dragged(l);
        l.style.transform = "";
        const a = l.animate([{ transform: `translateX(${from}px)` }, { transform: `translateX(${-d * W}px)` }], { duration: dur, easing: EASE, fill: "forwards" });
        a.onfinish = () => done(l.dataset.k!);
        incoming?.animate([{ transform: `translateX(${from + d * W}px)` }, { transform: "none" }], { duration: dur, easing: EASE });
      });
    } else {
      const out = dur * 0.4;
      leaving.forEach((l) => {
        l.dataset.anim = "1";
        const a = l.animate([{ opacity: 1 }, { opacity: 0 }], { duration: out, easing: "linear", fill: "forwards" });
        a.onfinish = () => done(l.dataset.k!);
      });
      incoming?.animate([{ opacity: 0, transform: `translateY(${d * move.dist}px)` }, { opacity: 1, transform: "none" }], { duration: dur - out, delay: out, easing: EASE, fill: "backwards" });
    }
    if (h0 !== null && Math.abs(h0 - h1) > 1) el.animate([{ height: `${h0}px` }, { height: `${h1}px` }], { duration: dur, easing: EASE });
  }, [cur, move]);

  // Keep the remembered height current (content inside a layer can change size, e.g. poll results).
  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      if (!el.querySelector(":scope > .leaving")) lastH.current = el.offsetHeight;
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={stage} className={`swap-stage swap-${axis} ${className}`} style={{ position: "relative" }}>
      {items.map((i) => (
        <div key={i.k} data-k={i.k} className={`layer${i.leaving ? " leaving" : ""}`} aria-hidden={i.leaving || undefined} inert={i.leaving || undefined}>
          {i.k === cur && !i.leaving ? children : i.node}
        </div>
      ))}
    </div>
  );
}
