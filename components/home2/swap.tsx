"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { EASE, motionOK } from "@/components/home2/util";

/**
 * Swaps its content when `k` changes: the old layer slides out and fades while the new one slides in from the
 * direction of travel (dir = +1: from the right / below; -1: from the left / above), and the box animates to
 * the new height. The leaving layer keeps its state (same React key) until its animation ends.
 */
export function Swap({ k, dir, axis = "x", dist = 40, duration = 360, className = "", children }: { k: string; dir: number; axis?: "x" | "y"; dist?: number; duration?: number; className?: string; children: ReactNode }) {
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
    const t = (v: number) => (move.axis === "x" ? `translateX(${v}px)` : `translateY(${v}px)`);
    incoming?.animate([{ opacity: 0, transform: t(move.dir * move.dist) }, { opacity: 1, transform: "none" }], { duration: move.duration, easing: EASE, fill: "backwards" });
    leaving.forEach((l) => {
      l.dataset.anim = "1";
      const a = l.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: t(-move.dir * move.dist * 0.75) }], { duration: move.duration * 0.8, easing: EASE, fill: "forwards" });
      a.onfinish = () => done(l.dataset.k!);
    });
    if (h0 !== null && Math.abs(h0 - h1) > 1) el.animate([{ height: `${h0}px` }, { height: `${h1}px` }], { duration: move.duration, easing: EASE });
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
    <div ref={stage} className={`swap-stage ${className}`} style={{ position: "relative" }}>
      {items.map((i) => (
        <div key={i.k} data-k={i.k} className={`layer${i.leaving ? " leaving" : ""}`} aria-hidden={i.leaving || undefined} inert={i.leaving || undefined}>
          {i.k === cur && !i.leaving ? children : i.node}
        </div>
      ))}
    </div>
  );
}
