"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { EASE, motionOK } from "@/components/home2/util";

/** Play the "bars grow in" motion on the marks inside an element. */
export function growMarks(root: Element, delay = 0) {
  if (!motionOK()) return;
  const bars = [...root.querySelectorAll<HTMLElement>(".inn i")];
  bars.forEach((b, i) => b.animate([{ transform: "scaleY(0)" }, { transform: "none" }], { duration: 440, delay: delay + (i / Math.max(1, bars.length)) * 320, easing: EASE, fill: "backwards" }));
  root.querySelectorAll<HTMLElement>(".track i, .gbar i, .bf i").forEach((b, i) => b.animate([{ transform: "scaleX(0)" }, { transform: "none" }], { duration: 560, delay: delay + 60 + i * 45, easing: EASE, fill: "backwards" }));
}

/**
 * Marks inside grow in when the block first scrolls into view. Nothing is hidden at rest: blocks already on
 * screen at load stay still, and reduced motion skips it.
 */
export function Grow({ children, className, id, as = "div", ...rest }: { children: ReactNode; className?: string; id?: string; as?: "div" | "section"; "aria-labelledby"?: string }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !motionOK() || !("IntersectionObserver" in window)) return;
    let first = true;
    const io = new IntersectionObserver(([en]) => {
      if (first) {
        first = false;
        if (en.isIntersecting) io.disconnect();
        return;
      }
      if (en.isIntersecting) {
        io.disconnect();
        growMarks(el, 80);
      }
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const Tag = as;
  return (
    <Tag ref={ref as never} className={className} id={id} {...rest}>
      {children}
    </Tag>
  );
}
